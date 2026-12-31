import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import express, { type NextFunction, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import {
  generateSessionId,
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
  type TokenPayload,
} from './crypto.ts';
import { generateAdvisorReply, isAiAdvisorConfigured, type AiChatTurn } from './ai.ts';
import {
  extractStudentIdSequence,
  formatStudentIdCode,
  generateNextCertificateCode,
  generateNextMembershipCode,
  generateNextStudentIdCode,
  getDb,
  getNextStudentIdSequence,
  type SyllabusModule,
} from './db.ts';
import { MSG, bi } from './messages.ts';
import { getModuleQuiz, MODULE_LEVELS, type QuizQuestion } from './moduleQuizzes.ts';
import { adminAuth } from '../src/lib/firebase-admin.ts';
import { requireFirebaseAuth, type AuthRequest } from '../src/middleware/auth.ts';
import { isPostgresConfigured } from '../src/db/index.ts';
import {
  deletePostgresStudentByEmailOrPhone,
  getPostgresUserByEmail,
  getPostgresUserByIdentifier,
  getOrCreateFirebaseUser,
  syncStudentAccountToPostgres,
  updatePostgresStudentPassword,
} from '../src/db/users.ts';

interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
  rawBody?: Buffer;
}

const SESSION_COOKIE_NAME = 'ssr_session';
// 10 years — sessions remain active until explicit logout, password reset, admin revoke, or account deletion
const SESSION_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365 * 10;

function setSessionCookie(res: Response, token: string): void {
  const value = encodeURIComponent(token);
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${value}; Path=/; Max-Age=${SESSION_COOKIE_MAX_AGE_SEC}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res: Response): void {
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function readCookieValue(req: Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      const val = part.slice(idx + 1).trim();
      if (!val) return null;
      try {
        return decodeURIComponent(val);
      } catch {
        return null;
      }
    }
  }
  return null;
}

function getAuthTokenFromRequest(req: Request): {
  token: string | null;
  source: 'bearer' | 'cookie' | 'none';
} {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookieToken = readCookieValue(req, SESSION_COOKIE_NAME);
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return { token: null, source: 'none' };
}

function isValidCookieCsrf(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const requestedWith = req.headers['x-requested-with'];
  if (typeof requestedWith === 'string' && requestedWith === 'SSR-TechHub') {
    return true;
  }
  const origin = req.headers.origin;
  const forwardedHost = req.headers['x-forwarded-host'];
  const hostHeader = (typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : '') || req.headers.host || '';
  if (typeof origin === 'string' && hostHeader) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost === hostHeader.toLowerCase()) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const OFFICIAL_ADMIN_EMAIL = 'ssrtechnologiesofficial@gmail.com';
const otpRateMap = new Map<string, { count: number; lastSentAt: number; windowStart: number }>();
const aiRateMap = new Map<string, { count: number; windowStart: number }>();

function stripEnvQuotes(val: string | undefined): string {
  if (!val) return '';
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getEnvAdminConfig(): { email: string; password: string } | null {
  const rawEmail = stripEnvQuotes(process.env.ADMIN_EMAIL);
  const password = stripEnvQuotes(process.env.ADMIN_PASSWORD);
  if (password) {
    return { email: rawEmail || OFFICIAL_ADMIN_EMAIL, password };
  }
  return null;
}

function getSmsGatewayConfig():
  | { provider: 'fast2sms'; apiKey: string }
  | { provider: 'twilio'; accountSid: string; authToken: string; fromNumber: string }
  | null {
  const fast2smsKey = process.env.FAST2SMS_API_KEY?.trim() || '';
  if (fast2smsKey) {
    return { provider: 'fast2sms', apiKey: fast2smsKey };
  }
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim() || '';
  const token = process.env.TWILIO_AUTH_TOKEN?.trim() || '';
  const from = process.env.TWILIO_FROM_NUMBER?.trim() || '';
  if (sid && token && from) {
    return { provider: 'twilio', accountSid: sid, authToken: token, fromNumber: from };
  }
  return null;
}

async function sendOtpSms(
  phone10: string,
  otp: string,
  roleLabel: 'Admin' | 'Student'
): Promise<boolean> {
  const sms = getSmsGatewayConfig();
  if (!sms) return false;

  if (sms.provider === 'fast2sms') {
    const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: sms.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: phone10,
      }),
    });
    return resp.ok;
  }

  const authBasic = Buffer.from(`${sms.accountSid}:${sms.authToken}`).toString('base64');
  const body = new URLSearchParams({
    To: `+91${phone10}`,
    From: sms.fromNumber,
    Body: `SSR TechHub ${roleLabel} password reset OTP: ${otp}. Valid for 10 minutes. Do not share.`,
  });
  const resp = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sms.accountSid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authBasic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );
  return resp.ok;
}

async function sendAdminOtpSms(phone10: string, otp: string): Promise<boolean> {
  return sendOtpSms(phone10, otp, 'Admin');
}

function maskPhone(phone: string | null | undefined): string | null {
  if (!phone || phone.length < 4) return null;
  return `******${phone.slice(-4)}`;
}

function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return null;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, local.length - 2))}@${domain}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEmailGatewayConfig():
  | { provider: 'resend'; apiKey: string; from: string }
  | {
      provider: 'smtp';
      host: string;
      port: number;
      user: string;
      pass: string;
      from: string;
    }
  | null {
  const stripQuotes = (v: string) => v.trim().replace(/^['"]|['"]$/g, '').trim();
  const resendApiKey = stripQuotes(process.env.RESEND_API_KEY || '');
  const emailFrom = stripQuotes(process.env.EMAIL_FROM || '');
  const user = stripQuotes(process.env.SMTP_USER || '');
  const rawHost = stripQuotes(process.env.SMTP_HOST || '');
  const host = rawHost || (/@gmail\.com$/i.test(user) ? 'smtp.gmail.com' : '');
  const rawPass = stripQuotes(process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '');
  const pass = /gmail\.com/i.test(host) ? rawPass.replace(/\s+/g, '') : rawPass;
  const portRaw = Number(stripQuotes(process.env.SMTP_PORT || '465') || '465');
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : 465;
  const smtpFrom = stripQuotes(process.env.SMTP_FROM || '') || user;
  const hasSmtp = Boolean(host && user && pass);

  if (hasSmtp) {
    return { provider: 'smtp', host, port, user, pass, from: smtpFrom };
  }
  if (resendApiKey) {
    return {
      provider: 'resend',
      apiKey: resendApiKey,
      from: emailFrom || 'SSR TechHub <onboarding@resend.dev>',
    };
  }
  return null;
}

async function sendPasswordResetEmail(
  toEmail: string,
  otp: string,
  studentName: string
): Promise<{ ok: boolean; error?: string }> {
  const cfg = getEmailGatewayConfig();
  if (!cfg) return { ok: false, error: MSG.EMAIL_GATEWAY_NOT_CONFIGURED };

  const safeName = escapeHtml(studentName || 'Student');
  const safeOtp = escapeHtml(otp);
  const subject = 'SSR TechHub — Student Password Reset Code';
  const textBody = [
    `Hello ${studentName || 'Student'},`,
    '',
    `Your SSR TechHub password reset verification code is: ${otp}`,
    '',
    'This 6-digit code is valid for 10 minutes. Do not share this code with anyone.',
    'If you did not request a password reset, you can safely ignore this email.',
    '',
    '— SSR TechHub Team',
  ].join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; color: #0f172a;">
      <div style="padding-bottom: 16px; border-bottom: 2px solid #008FA3; margin-bottom: 20px;">
        <h2 style="margin: 0; font-size: 20px; color: #008FA3;">SSR TechHub</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #475569;">Student Password Reset Request</p>
      </div>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 12px;">Hello <strong>${safeName}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
        Use the 6-digit verification code below to reset your SSR TechHub student account password:
      </p>
      <div style="text-align: center; margin: 24px 0; padding: 16px; background: #ecfeff; border: 1px solid #a5f3fc; border-radius: 10px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #007285; font-family: monospace;">${safeOtp}</span>
      </div>
      <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 8px;">
        This code expires in <strong>10 minutes</strong>. Never share this code with anyone.
      </p>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 16px 0 0;">
        If you did not request this password reset, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  if (cfg.provider === 'resend') {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: cfg.from,
        to: [toEmail],
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });
    if (!resp.ok) {
      let msg = '';
      try {
        const data = (await resp.json()) as { message?: string };
        msg = typeof data?.message === 'string' ? data.message : '';
      } catch {
        // ignore JSON parse error
      }
      if (resp.status === 403 || /verify a domain|testing emails/i.test(msg)) {
        return {
          ok: false,
          error: bi(
            'Resend test mode only allows sending to your own Resend account email. Verify a domain in Resend and set EMAIL_FROM, or configure Gmail SMTP.',
            'Resend టెస్ట్ మోడ్‌లో మీ Resend అకౌంట్ మెయిల్‌కే మెయిల్స్ వెళ్తాయి. ఇతర స్టూడెంట్స్‌కి పంపడానికి Resend లో డొమైన్ వెరిఫై చేసి EMAIL_FROM పెట్టండి లేదా Gmail SMTP వాడండి.'
          ),
        };
      }
      console.warn('Email delivery rejected by Resend:', resp.status);
      return { ok: false, error: MSG.EMAIL_SEND_FAILED };
    }
    return { ok: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      requireTLS: cfg.port === 587,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    await transporter.sendMail({
      from: cfg.from,
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return { ok: true };
  } catch (err) {
    const e = err as { code?: string; responseCode?: number };
    if (e?.code === 'EAUTH' || e?.responseCode === 535 || e?.responseCode === 534) {
      const lenNoteEn =
        /gmail\.com/i.test(cfg.host) && cfg.pass.length !== 16
          ? ` Your saved SMTP_PASS currently has ${cfg.pass.length} characters (a Google App Password must be exactly 16 letters).`
          : '';
      const lenNoteTe =
        /gmail\.com/i.test(cfg.host) && cfg.pass.length !== 16
          ? ` ప్రస్తుతం సేవ్ అయిన SMTP_PASS లో ${cfg.pass.length} అక్షరాలు ఉన్నాయి (Google App Password సరిగ్గా 16 అక్షరాలు ఉండాలి).`
          : '';
      if (e?.responseCode === 534) {
        return {
          ok: false,
          error: bi(
            `Google returned error 534 (App Password required). Enable 2-Step Verification and replace SMTP_PASS in Settings → Secrets with a 16-letter App Password from myaccount.google.com/apppasswords.${lenNoteEn}`,
            `Google 534 ఎర్రర్ పంపింది (App Password అవసరం). 2-Step Verification ఆన్ చేసి, myaccount.google.com/apppasswords నుండి 16 అక్షరాల App Password ని Settings → Secrets లో SMTP_PASS గా పెట్టండి.${lenNoteTe}`
          ),
        };
      }
      return {
        ok: false,
        error: bi(
          `Google returned error 535 (wrong Gmail or App Password). Make sure SMTP_USER matches the exact Gmail account where you created the 16-letter App Password in SMTP_PASS.${lenNoteEn}`,
          `Google 535 ఎర్రర్ పంపింది (Gmail లేదా App Password సరిపోలడం లేదు). మీరు ఏ Gmail అకౌంట్‌లో 16 అక్షరాల App Password క్రియేట్ చేశారో, SMTP_USER లో సరిగ్గా అదే Gmail ఉండాలి.${lenNoteTe}`
        ),
      };
    }
    if (e?.code === 'ESOCKET' || e?.code === 'ECONNECTION' || e?.code === 'ETIMEDOUT') {
      return {
        ok: false,
        error: bi(
          'Could not connect to the email server. Check SMTP_HOST (smtp.gmail.com) and SMTP_PORT (465 or 587).',
          'ఇమెయిల్ సర్వర్‌కు కనెక్ట్ కాలేదు. SMTP_HOST (smtp.gmail.com) మరియు SMTP_PORT (465 లేదా 587) సరిచూడండి.'
        ),
      };
    }
    console.warn('Email delivery rejected by SMTP:', e?.code || 'UNKNOWN', e?.responseCode || '');
    return { ok: false, error: MSG.EMAIL_SEND_FAILED };
  }
}

function generateRecoveryKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    return out;
  };
  return `SSR-${part(4)}-${part(4)}-${part(4)}`;
}

function normalizeRecoveryKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email.trim());
}

function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (/[a-zA-Z]/.test(trimmed)) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function isValidPhone(phone: string): boolean {
  return /^\d{10}$/.test(phone);
}

function isValidUpiId(vpa: string): boolean {
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/.test(vpa.trim());
}

function isValidIfsc(ifsc: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
}

function isValidUtr(utr: string): boolean {
  return /^[A-Za-z0-9]{10,24}$/.test(utr.trim());
}

function getRazorpayConfig(): { keyId: string; keySecret: string; webhookSecret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
  if (keyId && keySecret) {
    return { keyId, keySecret, webhookSecret };
  }
  return null;
}

interface PaymentSettingsRow {
  merchant_name: string;
  merchant_upi_id: string;
  bank_account_name: string;
  bank_account_number: string;
  bank_ifsc: string;
  bank_name: string;
  updated_at: string;
}

function getPaymentSettings(db: DatabaseSync): PaymentSettingsRow {
  const row = db
    .prepare(
      `SELECT merchant_name, merchant_upi_id, bank_account_name, bank_account_number, bank_ifsc, bank_name, updated_at
       FROM institute_payment_settings WHERE id = 1`
    )
    .get() as unknown as PaymentSettingsRow | undefined;
  return {
    merchant_name:
      row?.merchant_name?.trim() || process.env.MERCHANT_NAME?.trim() || 'SSR Technologies',
    merchant_upi_id: row?.merchant_upi_id?.trim() || process.env.MERCHANT_UPI_ID?.trim() || '',
    bank_account_name:
      row?.bank_account_name?.trim() ||
      process.env.BANK_ACCOUNT_NAME?.trim() ||
      'SSR Technologies',
    bank_account_number:
      row?.bank_account_number?.trim() || process.env.BANK_ACCOUNT_NUMBER?.trim() || '',
    bank_ifsc: (row?.bank_ifsc?.trim() || process.env.BANK_IFSC?.trim() || '').toUpperCase(),
    bank_name: row?.bank_name?.trim() || process.env.BANK_NAME?.trim() || '',
    updated_at: row?.updated_at || new Date().toISOString(),
  };
}

interface PaymentOrderRow {
  id: number;
  order_ref: string;
  user_id: number;
  payment_type: 'membership' | 'course_enrollment';
  course_id: number | null;
  original_amount: number;
  discount_amount: number;
  payable_amount: number;
  payment_method: 'qr' | 'upi' | 'netbanking' | 'card';
  provider: 'razorpay_live' | 'direct_upi' | 'bank_transfer';
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  utr_reference: string | null;
  status: string;
}

function fulfillVerifiedOrder(
  db: DatabaseSync,
  order: PaymentOrderRow,
  options: {
    gatewayName: string;
    gatewayPaymentId: string;
    adminUserId?: number | null;
    verificationNote?: string;
  }
) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const fresh = db
      .prepare('SELECT status FROM payment_orders WHERE id = ?')
      .get(order.id) as { status: string } | undefined;

    if (!fresh) {
      db.exec('ROLLBACK');
      throw new Error('ORDER_MISSING');
    }
    if (fresh.status === 'paid') {
      db.exec('COMMIT');
      return { alreadyPaid: true, enrollment: null, membership: null };
    }

    db.prepare(
      `UPDATE payment_orders
       SET status = 'paid',
           razorpay_payment_id = COALESCE(razorpay_payment_id, ?),
           verified_by_admin_id = ?,
           verification_note = ?,
           verified_at = datetime('now')
       WHERE id = ?`
    ).run(
      options.gatewayPaymentId,
      options.adminUserId ?? null,
      options.verificationNote ?? '',
      order.id
    );

    if (order.payment_type === 'course_enrollment' && order.course_id) {
      const course = db
        .prepare('SELECT id, slug, name, syllabus_json FROM courses WHERE id = ?')
        .get(order.course_id) as
        | { id: number; slug: string; name: string; syllabus_json: string }
        | undefined;
      if (!course) {
        db.exec('ROLLBACK');
        throw new Error('COURSE_MISSING');
      }

      const existingEnr = db
        .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(order.user_id, order.course_id) as { id: number } | undefined;

      let enrollmentId: number;
      if (existingEnr) {
        enrollmentId = existingEnr.id;
      } else {
        const ins = db
          .prepare(
            `INSERT INTO enrollments (user_id, course_id, original_fee, discount_amount, paid_fee, progress_pct, completed_modules_json)
             VALUES (?, ?, ?, ?, ?, 0, '[]')`
          )
          .run(
            order.user_id,
            order.course_id,
            order.original_amount,
            order.discount_amount,
            order.payable_amount
          );
        enrollmentId = Number(ins.lastInsertRowid);
      }

      db.prepare(
        `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status)
         VALUES (?, 'course_enrollment', ?, ?, ?, ?, ?, 'paid')`
      ).run(
        order.user_id,
        enrollmentId,
        order.payable_amount,
        order.discount_amount,
        options.gatewayName,
        options.gatewayPaymentId
      );

      db.exec('COMMIT');
      return {
        alreadyPaid: false,
        enrollment: {
          id: enrollmentId,
          courseId: course.id,
          courseSlug: course.slug,
          courseName: course.name,
          originalFee: order.original_amount,
          discountAmount: order.discount_amount,
          paidFee: order.payable_amount,
          progressPct: 0,
        },
        syllabus: parseSyllabus(course.syllabus_json),
        membership: null,
      };
    }

    // Membership fulfillment (₹500)
    const existingMem = db
      .prepare('SELECT id, membership_code, status, remaining_hours FROM memberships WHERE user_id = ?')
      .get(order.user_id) as
      | { id: number; membership_code: string; status: string; remaining_hours: number }
      | undefined;

    let membershipId: number;
    if (existingMem) {
      membershipId = existingMem.id;
      db.prepare(
        `UPDATE memberships
         SET status = 'active', total_hours = 30, remaining_hours = 30,
             issued_at = datetime('now'), expires_at = datetime('now', '+1 year')
         WHERE id = ?`
      ).run(membershipId);
      db.prepare(
        `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason)
         VALUES (?, ?, ?, ?, 30, ?)`
      ).run(
        membershipId,
        options.adminUserId ?? null,
        30 - existingMem.remaining_hours,
        existingMem.remaining_hours,
        `Computer Lab Membership renewed via ${order.payment_method.toUpperCase()} (${options.gatewayPaymentId})`
      );
    } else {
      const code = generateNextMembershipCode(db);
      const ins = db
        .prepare(
          `INSERT INTO memberships (user_id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at)
           VALUES (?, ?, 'active', 30, 30, datetime('now'), datetime('now', '+1 year'))`
        )
        .run(order.user_id, code);
      membershipId = Number(ins.lastInsertRowid);
      db.prepare(
        `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason)
         VALUES (?, ?, 30, 0, 30, ?)`
      ).run(
        membershipId,
        options.adminUserId ?? null,
        `Computer Lab Membership activated via ${order.payment_method.toUpperCase()} (${options.gatewayPaymentId})`
      );
    }

    db.prepare(
      `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status)
       VALUES (?, 'membership', ?, ?, 0, ?, ?, 'paid')`
    ).run(
      order.user_id,
      membershipId,
      order.payable_amount,
      options.gatewayName,
      options.gatewayPaymentId
    );

    const createdMem = db
      .prepare(
        `SELECT id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at
         FROM memberships WHERE id = ?`
      )
      .get(membershipId) as {
      id: number;
      membership_code: string;
      status: string;
      total_hours: number;
      remaining_hours: number;
      issued_at: string;
      expires_at: string;
    };

    db.exec('COMMIT');
    return {
      alreadyPaid: false,
      enrollment: null,
      membership: {
        id: createdMem.id,
        membershipCode: createdMem.membership_code,
        status: createdMem.status,
        totalHours: createdMem.total_hours,
        remainingHours: createdMem.remaining_hours,
        issuedAt: createdMem.issued_at,
        expiresAt: createdMem.expires_at,
      },
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\+/g, 'pp')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseSyllabus(raw: string): SyllabusModule[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseCompletedModules(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function ensureLocalUserForFirebase(
  db: DatabaseSync,
  decoded: { uid: string; email?: string; name?: string }
): { id: number; role: 'student' | 'admin'; studentIdCode: string | null } {
  const email = (decoded.email || '').trim().toLowerCase();
  if (email) {
    const existing = db
      .prepare('SELECT id, role, student_id_code FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email) as { id: number; role: 'student' | 'admin'; student_id_code: string | null } | undefined;
    if (existing) {
      let studentIdCode = existing.student_id_code;
      if (existing.role === 'student' && !studentIdCode) {
        studentIdCode = generateNextStudentIdCode(db, 'ST');
        db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(studentIdCode, existing.id);
      }
      return { id: existing.id, role: existing.role, studentIdCode };
    }
  }

  const fallbackEmail = email || `${decoded.uid}@firebase.local`;
  const byFallback = db
    .prepare('SELECT id, role, student_id_code FROM users WHERE LOWER(email) = LOWER(?)')
    .get(fallbackEmail) as { id: number; role: 'student' | 'admin'; student_id_code: string | null } | undefined;
  if (byFallback) {
    return { id: byFallback.id, role: byFallback.role, studentIdCode: byFallback.student_id_code };
  }

  const displayName = (decoded.name?.trim() || fallbackEmail.split('@')[0] || 'Student').slice(0, 80);
  const role: 'student' | 'admin' =
    email === OFFICIAL_ADMIN_EMAIL ? 'admin' : 'student';
  const studentIdCode = role === 'student' ? generateNextStudentIdCode(db, 'ST') : null;
  const randomPasswordHash = hashPassword(crypto.randomUUID());

  const result = db
    .prepare(
      `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code)
       VALUES (?, ?, NULL, ?, ?, 'online', ?)`
    )
    .run(displayName, fallbackEmail, randomPasswordHash, role, studentIdCode);

  return { id: Number(result.lastInsertRowid), role, studentIdCode };
}

async function resolveBearerTokenAsync(token: string): Promise<TokenPayload | null> {
  const hmacPayload = verifyToken(token);
  const db = getDb();

  if (hmacPayload) {
    let user = db
      .prepare('SELECT id, role, email FROM users WHERE id = ?')
      .get(hmacPayload.userId) as { id: number; role: string; email: string | null } | undefined;

    // Prevent stale numeric ID collisions after serverless cold starts when email is encoded
    if (
      user &&
      hmacPayload.email &&
      user.email &&
      user.email.trim().toLowerCase() !== hmacPayload.email.trim().toLowerCase()
    ) {
      user = undefined;
    }

    // If not matched by ID (e.g., after cold start / DB reset), look up by email locally first
    if (!user && hmacPayload.email) {
      user = db
        .prepare('SELECT id, role, email FROM users WHERE LOWER(email) = LOWER(?) AND role = ?')
        .get(hmacPayload.email, hmacPayload.role) as
        | { id: number; role: string; email: string | null }
        | undefined;
    }

    // Restore user seamlessly from PostgreSQL if missing locally; reject if deleted
    if (
      !user &&
      isPostgresConfigured() &&
      (hmacPayload.role === 'student' || hmacPayload.role === 'admin') &&
      hmacPayload.email
    ) {
      try {
        const pgUser = await getPostgresUserByEmail(hmacPayload.email);
        if (!pgUser || pgUser.role !== hmacPayload.role) {
          return null;
        }
        const restoredCode =
          hmacPayload.role === 'student'
            ? pgUser.studentIdCode || generateNextStudentIdCode(db, 'ST')
            : null;
        const restoredType: 'online' | 'in_person' =
          pgUser.studentType === 'in_person' ? 'in_person' : 'online';
        const existingLocal = db
          .prepare('SELECT id, role, email FROM users WHERE LOWER(email) = LOWER(?)')
          .get(pgUser.email || hmacPayload.email) as
          | { id: number; role: string; email: string | null }
          | undefined;
        if (existingLocal) {
          user = existingLocal;
        } else {
          const ins = db
            .prepare(
              `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              pgUser.name,
              pgUser.email,
              pgUser.phone,
              pgUser.passwordHash || hashPassword(crypto.randomBytes(24).toString('hex')),
              hmacPayload.role,
              restoredType,
              restoredCode
            );
          user = {
            id: Number(ins.lastInsertRowid),
            role: hmacPayload.role,
            email: pgUser.email,
          };
        }
      } catch (err) {
        console.error('PostgreSQL user restore warning during session check:', err);
        return null;
      }
    }

    if (!user || user.role !== hmacPayload.role) {
      return null;
    }
    if (hmacPayload.role === 'student' && hmacPayload.sessionId) {
      const session = db
        .prepare('SELECT is_active FROM student_sessions WHERE token_id = ? AND user_id = ?')
        .get(hmacPayload.sessionId, user.id) as { is_active: number } | undefined;
      if (session && session.is_active !== 1) {
        return null;
      }
    }
    return {
      ...hmacPayload,
      userId: user.id,
      email: user.email || hmacPayload.email,
    };
  }

  // Fallback: cryptographically verify Firebase ID tokens (3-segment JWT)
  if (token.split('.').length === 3) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const localUser = ensureLocalUserForFirebase(db, decoded);
      return {
        userId: localUser.id,
        role: localUser.role,
      };
    } catch {
      return null;
    }
  }

  return null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { token, source } = getAuthTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ error: MSG.UNAUTHORIZED });
    return;
  }

  if (source === 'cookie' && !isValidCookieCsrf(req)) {
    res.status(403).json({ error: 'Cross-site request blocked.' });
    return;
  }

  resolveBearerTokenAsync(token)
    .then((payload) => {
      if (!payload) {
        if (source === 'cookie') {
          clearSessionCookie(res);
        }
        res.status(401).json({ error: MSG.SESSION_EXPIRED });
        return;
      }
      req.auth = payload;
      next();
    })
    .catch(() => {
      res.status(401).json({ error: MSG.SESSION_EXPIRED });
    });
}

function requireStudent(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'student') {
      res.status(403).json({ error: MSG.FORBIDDEN_STUDENT });
      return;
    }
    next();
  });
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({ error: MSG.FORBIDDEN_ADMIN });
      return;
    }
    next();
  });
}

async function resolveOptionalAuth(req: Request): Promise<TokenPayload | null> {
  const { token } = getAuthTokenFromRequest(req);
  if (!token) return null;
  return resolveBearerTokenAsync(token);
}

function summarizeSyllabus(syllabus: SyllabusModule[]) {
  const chapterPreviews = syllabus.map((ch, idx) => ({
    title: ch.title,
    level: ch.level || MODULE_LEVELS[idx] || 'Intermediate',
    hours: ch.hours,
    topicCount: Array.isArray(ch.topics) ? ch.topics.length : 0,
  }));
  const totalChapters = chapterPreviews.length;
  const totalTopics = chapterPreviews.reduce((sum, ch) => sum + ch.topicCount, 0);
  return { chapterPreviews, totalChapters, totalTopics };
}

function buildQuizReview(questions: QuizQuestion[], answers: number[]) {
  return questions.map((q, idx) => {
    const selectedIndex = Number.isInteger(answers[idx]) ? answers[idx] : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    return {
      index: idx,
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });
}

function parseAnswersArray(jsonStr: string): number[] {
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed.map((v) => Number(v)) : [];
  } catch {
    return [];
  }
}

interface CertificateDbRow {
  certificate_code: string;
  course_id: number;
  student_id_code: string;
  student_name: string;
  course_name: string;
  duration: string;
  mode: string;
  score: number;
  total_questions: number;
  percentage: number;
  grade: string;
  issued_at: string;
}

function mapCertificateRow(row: CertificateDbRow, courseSlug: string) {
  return {
    certificateCode: row.certificate_code,
    courseId: row.course_id,
    courseSlug,
    courseName: row.course_name,
    studentIdCode: row.student_id_code,
    studentName: row.student_name,
    duration: row.duration,
    mode: row.mode,
    score: row.score,
    totalQuestions: row.total_questions,
    percentage: row.percentage,
    grade: row.grade,
    issuedAt: row.issued_at,
  };
}

function computeCertificateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+ (Distinction)';
  if (percentage >= 80) return 'A (Excellent)';
  if (percentage >= 70) return 'B+ (First Class)';
  if (percentage >= 60) return 'B (Pass)';
  return 'Needs Retake';
}

interface FinalExamItem extends QuizQuestion {
  moduleNumber: number;
  moduleLevel: string;
}

function buildFinalCourseExam(courseSlug: string, syllabus: SyllabusModule[]): FinalExamItem[] {
  const items: FinalExamItem[] = [];
  syllabus.forEach((mod, modIdx) => {
    const quiz = getModuleQuiz(courseSlug, modIdx);
    const level = mod.level || MODULE_LEVELS[modIdx] || 'Intermediate';
    if (quiz.length === 0) return;
    const picks = quiz.length >= 4 ? [0, 3] : quiz.length >= 2 ? [0, 1] : [0];
    for (const qIdx of picks) {
      const q = quiz[qIdx];
      if (!q) continue;
      items.push({
        ...q,
        moduleNumber: modIdx + 1,
        moduleLevel: level,
      });
    }
  });
  return items;
}

export function createApp(): express.Express {
  const app = express();
  app.set('trust proxy', true);
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as AuthenticatedRequest).rawBody = buf;
      },
    })
  );

  // Ensure DB is initialized on boot without crashing module load in serverless runtimes
  try {
    getDb();
  } catch (err) {
    console.error('Database initialization warning:', err instanceof Error ? err.message : String(err));
  }

  app.get('/api/health', (_req, res) => {
    try {
      const db = getDb();
      const row = db.prepare('SELECT COUNT(*) AS cnt FROM courses').get() as { cnt: number };
      res.json({
        ok: true,
        service: 'SSR Technologies API',
        dbReady: true,
        persistentDb: isPostgresConfigured() ? 'postgres' : 'sqlite-local',
        courseCount: row.cnt,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        service: 'SSR Technologies API',
        dbReady: false,
        error: err instanceof Error ? err.message : 'Database initialization failed',
      });
    }
  });

  // ==========================================
  // SSR TECHHUB AI COURSE ADVISOR ROUTES
  // ==========================================
  app.get('/api/ai/status', (_req, res) => {
    res.json({
      configured: isAiAdvisorConfigured(),
    });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = 5 * 60 * 1000;
    const maxRequests = 20;
    const entry = aiRateMap.get(ip);
    if (!entry || now - entry.windowStart > windowMs) {
      aiRateMap.set(ip, { count: 1, windowStart: now });
    } else {
      if (entry.count >= maxRequests) {
        res.status(429).json({
          error:
            'Too many messages sent. Please wait a couple of minutes or chat with us directly on WhatsApp.',
        });
        return;
      }
      entry.count += 1;
    }

    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Please type a question for the AI Course Advisor.' });
      return;
    }
    if (rawMessage.length > 1000) {
      res.status(400).json({ error: 'Message is too long. Please keep it under 1,000 characters.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: AiChatTurn[] = rawHistory
      .filter(
        (t: unknown): t is { role: 'user' | 'assistant'; text: string } =>
          Boolean(t) &&
          typeof t === 'object' &&
          'role' in t &&
          'text' in t &&
          ((t as { role: unknown }).role === 'user' || (t as { role: unknown }).role === 'assistant') &&
          typeof (t as { text: unknown }).text === 'string'
      )
      .slice(-8)
      .map((t: { role: 'user' | 'assistant'; text: string }) => ({
        role: t.role,
        text: t.text.trim().slice(0, 1000),
      }));

    try {
      const db = getDb();
      const rows = db
        .prepare(
          'SELECT slug, name, description, fee, duration, mode, syllabus_json FROM courses ORDER BY id ASC'
        )
        .all() as Array<{
        slug: string;
        name: string;
        description: string;
        fee: number;
        duration: string;
        mode: string;
        syllabus_json: string;
      }>;

      const courses = rows.map((row) => {
        let totalChapters = 6;
        let totalTopics = 30;
        try {
          const parsed = JSON.parse(row.syllabus_json) as SyllabusModule[];
          if (Array.isArray(parsed)) {
            totalChapters = parsed.length;
            totalTopics = parsed.reduce((acc, m) => acc + (Array.isArray(m.topics) ? m.topics.length : 0), 0);
          }
        } catch {
          // keep default counts
        }
        return {
          name: row.name,
          slug: row.slug,
          duration: row.duration,
          mode: row.mode,
          fee: row.fee,
          description: row.description,
          totalChapters,
          totalTopics,
        };
      });

      const result = await generateAdvisorReply({
        message: rawMessage,
        history,
        courses,
      });

      if (!result.ok) {
        res.status(result.status ?? 502).json({
          error: result.error || 'Unable to reach the AI Course Advisor right now.',
        });
        return;
      }

      res.json({ reply: result.reply });
    } catch {
      res.status(500).json({
        error: 'Unable to process your request right now. Please try again shortly.',
      });
    }
  });

  // ==========================================
  // PUBLIC COURSE CATALOG ROUTES
  // ==========================================
  app.get('/api/courses', async (req, res) => {
    const db = getDb();
    const auth = await resolveOptionalAuth(req);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (search) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (mode && mode !== 'All') {
      if (mode === 'In-person' || mode === 'Online' || mode === 'Both') {
        conditions.push('mode = ?');
        params.push(mode);
      }
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT id, slug, name, description, fee, duration, mode, syllabus_json, view_count, created_at
         FROM courses ${where}
         ORDER BY id ASC`
      )
      .all(...params) as Array<{
      id: number;
      slug: string;
      name: string;
      description: string;
      fee: number;
      duration: string;
      mode: string;
      syllabus_json: string;
      view_count: number;
      created_at: string;
    }>;

    const enrolledIds = new Set<number>();
    if (auth?.role === 'student') {
      const enrRows = db
        .prepare('SELECT course_id FROM enrollments WHERE user_id = ?')
        .all(auth.userId) as Array<{ course_id: number }>;
      for (const row of enrRows) {
        enrolledIds.add(row.course_id);
      }
    }

    res.json({
      courses: rows.map((r) => {
        const parsed = parseSyllabus(r.syllabus_json);
        const { chapterPreviews, totalChapters, totalTopics } = summarizeSyllabus(parsed);
        const enrolled = auth?.role === 'admin' ? true : enrolledIds.has(r.id);

        return {
          id: r.id,
          slug: r.slug,
          name: r.name,
          description: r.description,
          fee: r.fee,
          duration: r.duration,
          mode: r.mode,
          syllabus: parsed.map((m, idx) => ({
            ...m,
            level: m.level || MODULE_LEVELS[idx] || 'Intermediate',
          })),
          chapterPreviews,
          totalChapters,
          totalTopics,
          enrolled,
          viewCount: r.view_count,
          createdAt: r.created_at,
        };
      }),
    });
  });

  app.get('/api/courses/:slug', async (req, res) => {
    const db = getDb();
    const auth = await resolveOptionalAuth(req);
    const slug = String(req.params.slug || '').trim();
    const row = db
      .prepare(
        `SELECT id, slug, name, description, fee, duration, mode, syllabus_json, view_count, created_at
         FROM courses WHERE slug = ?`
      )
      .get(slug) as
      | {
          id: number;
          slug: string;
          name: string;
          description: string;
          fee: number;
          duration: string;
          mode: string;
          syllabus_json: string;
          view_count: number;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
      return;
    }

    db.prepare('UPDATE courses SET view_count = view_count + 1 WHERE id = ?').run(row.id);

    const parsed = parseSyllabus(row.syllabus_json);
    const { chapterPreviews, totalChapters, totalTopics } = summarizeSyllabus(parsed);

    let enrolled = auth?.role === 'admin';
    let enrollmentData: {
      id: number;
      originalFee: number;
      discountAmount: number;
      paidFee: number;
      progressPct: number;
      completedModules: number[];
      enrolledAt: string;
    } | null = null;

    let moduleTestAttempts: Array<{
      moduleIndex: number;
      score: number;
      totalQuestions: number;
      percentage: number;
      passed: boolean;
      submittedAt: string;
    }> = [];

    let courseCertificate: ReturnType<typeof mapCertificateRow> | null = null;

    if (auth?.role === 'student') {
      const enr = db
        .prepare(
          `SELECT id, original_fee, discount_amount, paid_fee, progress_pct, completed_modules_json, enrolled_at
           FROM enrollments WHERE user_id = ? AND course_id = ?`
        )
        .get(auth.userId, row.id) as
        | {
            id: number;
            original_fee: number;
            discount_amount: number;
            paid_fee: number;
            progress_pct: number;
            completed_modules_json: string;
            enrolled_at: string;
          }
        | undefined;

      if (enr) {
        enrolled = true;
        enrollmentData = {
          id: enr.id,
          originalFee: enr.original_fee,
          discountAmount: enr.discount_amount,
          paidFee: enr.paid_fee,
          progressPct: enr.progress_pct,
          completedModules: parseCompletedModules(enr.completed_modules_json),
          enrolledAt: enr.enrolled_at,
        };
        const attemptRows = db
          .prepare(
            `SELECT module_index, score, total_questions, percentage, passed, submitted_at
             FROM module_test_attempts
             WHERE user_id = ? AND course_id = ?
             ORDER BY module_index ASC`
          )
          .all(auth.userId, row.id) as Array<{
          module_index: number;
          score: number;
          total_questions: number;
          percentage: number;
          passed: number;
          submitted_at: string;
        }>;
        moduleTestAttempts = attemptRows.map((a) => ({
          moduleIndex: a.module_index,
          score: a.score,
          totalQuestions: a.total_questions,
          percentage: a.percentage,
          passed: Boolean(a.passed),
          submittedAt: a.submitted_at,
        }));

        const certRow = db
          .prepare(
            `SELECT certificate_code, course_id, student_id_code, student_name, course_name,
                    duration, mode, score, total_questions, percentage, grade, issued_at
             FROM course_certificates
             WHERE user_id = ? AND course_id = ?`
          )
          .get(auth.userId, row.id) as unknown as CertificateDbRow | undefined;
        if (certRow) {
          courseCertificate = mapCertificateRow(certRow, row.slug);
        }
      }
    }

    res.json({
      course: {
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        fee: row.fee,
        duration: row.duration,
        mode: row.mode,
        syllabus: parsed.map((m, idx) => ({
          ...m,
          level: m.level || MODULE_LEVELS[idx] || 'Intermediate',
        })),
        chapterPreviews,
        totalChapters,
        totalTopics,
        enrolled,
        enrollment: enrollmentData,
        moduleTestAttempts,
        certificate: courseCertificate,
        viewCount: row.view_count + 1,
        createdAt: row.created_at,
      },
    });
  });

  // ==========================================
  // AUTHENTICATION ROUTES
  // ==========================================
  app.post('/api/auth/register', async (req, res) => {
    const db = getDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: MSG.NAME_REQUIRED });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    if (email === OFFICIAL_ADMIN_EMAIL) {
      res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) OR phone = ?')
      .get(email, phone) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
      return;
    }

    if (isPostgresConfigured()) {
      try {
        const existingPg = await getPostgresUserByIdentifier(email, phone);
        if (existingPg) {
          res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
          return;
        }
      } catch (err) {
        console.error('PostgreSQL duplicate check failed during registration:', err);
        res.status(503).json({
          error:
            'Database connection temporarily unavailable. Please verify DATABASE_URL and try again.',
        });
        return;
      }
    }

    const hash = hashPassword(password);
    const studentIdCode = generateNextStudentIdCode(db, 'ST');

    if (isPostgresConfigured()) {
      try {
        await syncStudentAccountToPostgres({
          name,
          email,
          phone,
          passwordHash: hash,
          role: 'student',
          studentType: 'online',
          studentIdCode,
        });
      } catch (err) {
        console.error('PostgreSQL student registration failed:', err);
        res.status(503).json({
          error:
            'Unable to save your account right now. Please try again in a moment.',
        });
        return;
      }
    }

    const insertRes = db
      .prepare(
        `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code)
         VALUES (?, ?, ?, ?, 'student', 'online', ?)`
      )
      .run(name, email, phone, hash, studentIdCode);
    const newUserId = Number(insertRes.lastInsertRowid);

    const sessionId = generateSessionId();
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 200);
    const ipAddress = String(req.ip || req.socket.remoteAddress || '').slice(0, 64);

    db.prepare(
      `INSERT INTO student_sessions (user_id, token_id, user_agent, ip_address, is_active)
       VALUES (?, ?, ?, ?, 1)`
    ).run(newUserId, sessionId, userAgent, ipAddress);

    const token = signToken({ userId: newUserId, role: 'student', sessionId, email });
    setSessionCookie(res, token);

    const createdUserRow = db
      .prepare('SELECT created_at FROM users WHERE id = ?')
      .get(newUserId) as { created_at: string } | undefined;

    res.status(201).json({
      studentIdCode,
      token,
      user: {
        id: newUserId,
        name,
        email,
        phone,
        role: 'student',
        studentType: 'online',
        studentIdCode,
        courseProgressPct: 0,
        hasIdCard: false,
        createdAt: createdUserRow?.created_at || new Date().toISOString(),
      },
      hasActiveMembership: false,
      membership: null,
      message: bi(
        'Account created successfully. You are now signed in.',
        'ఖాతా విజయవంతంగా సృష్టించబడింది. మీరు ఇప్పుడు సైన్ ఇన్ అయ్యారు.'
      ),
    });
  });

  app.post('/api/auth/firebase-session', requireFirebaseAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const db = getDb();
      const localUser = ensureLocalUserForFirebase(db, decoded);

      if (isPostgresConfigured()) {
        try {
          await getOrCreateFirebaseUser({
            uid: decoded.uid,
            email: decoded.email || `${decoded.uid}@firebase.local`,
            name: decoded.name,
            studentIdCode: localUser.studentIdCode,
          });
        } catch (err) {
          console.error('PostgreSQL firebase-session sync warning:', err);
        }
      }

      const userRow = db
        .prepare(
          `SELECT id, name, email, phone, role, student_type, student_id_code, created_at
           FROM users WHERE id = ?`
        )
        .get(localUser.id) as
        | {
            id: number;
            name: string;
            email: string | null;
            phone: string | null;
            role: 'student' | 'admin';
            student_type: 'online' | 'in_person';
            student_id_code: string | null;
            created_at: string;
          }
        | undefined;

      if (!userRow) {
        res.status(500).json({ error: MSG.SERVER_ERROR });
        return;
      }

      let membership = null;
      let courseProgressPct = 0;
      let hasIdCard = false;

      if (userRow.role === 'student') {
        const memRow = db
          .prepare(
            `SELECT id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at
             FROM memberships
             WHERE user_id = ? AND status = 'active' AND datetime(expires_at) > datetime('now')`
          )
          .get(userRow.id) as
          | {
              id: number;
              membership_code: string;
              status: string;
              total_hours: number;
              remaining_hours: number;
              issued_at: string;
              expires_at: string;
            }
          | undefined;
        if (memRow) {
          membership = {
            id: memRow.id,
            membershipCode: memRow.membership_code,
            status: memRow.status,
            totalHours: memRow.total_hours,
            remainingHours: memRow.remaining_hours,
            issuedAt: memRow.issued_at,
            expiresAt: memRow.expires_at,
          };
        }
        const progressRow = db
          .prepare('SELECT AVG(progress_pct) AS avgPct FROM enrollments WHERE user_id = ?')
          .get(userRow.id) as { avgPct: number | null } | undefined;
        courseProgressPct =
          progressRow?.avgPct !== null && progressRow?.avgPct !== undefined
            ? Math.round(progressRow.avgPct)
            : 0;
        const idCardRow = db
          .prepare('SELECT id FROM student_id_cards WHERE user_id = ?')
          .get(userRow.id) as { id: number } | undefined;
        hasIdCard = Boolean(idCardRow);
      }

      res.json({
        user: {
          id: userRow.id,
          name: userRow.name,
          email: userRow.email,
          phone: userRow.phone,
          role: userRow.role,
          studentType: userRow.student_type,
          studentIdCode: userRow.student_id_code,
          courseProgressPct,
          hasIdCard,
          createdAt: userRow.created_at,
        },
        hasActiveMembership: Boolean(membership),
        membership,
      });
    } catch (error) {
      console.error('Failed to establish Firebase session:', error);
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const db = getDb();
    const identifierRaw =
      typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifierRaw || !password) {
      res.status(400).json({ error: MSG.INVALID_CREDENTIALS });
      return;
    }

    const normalizedPhone = normalizePhone(identifierRaw);
    let user = db
      .prepare(
        `SELECT id, name, email, phone, password_hash, role, student_type, student_id_code, created_at
         FROM users
         WHERE role = 'student' AND (LOWER(email) = LOWER(?) OR phone = ?)`
      )
      .get(identifierRaw, normalizedPhone) as
      | {
          id: number;
          name: string;
          email: string | null;
          phone: string | null;
          password_hash: string;
          role: 'student';
          student_type: 'online' | 'in_person';
          student_id_code: string | null;
          created_at: string;
        }
      | undefined;

    // Restore student account seamlessly from PostgreSQL if not found in local DB
    if (!user && isPostgresConfigured()) {
      try {
        const pgUser = await getPostgresUserByIdentifier(identifierRaw, normalizedPhone);
        if (pgUser && pgUser.passwordHash && verifyPassword(password, pgUser.passwordHash)) {
          const restoredCode = pgUser.studentIdCode || generateNextStudentIdCode(db, 'ST');
          const restoredType: 'online' | 'in_person' =
            pgUser.studentType === 'in_person' ? 'in_person' : 'online';
          const ins = db
            .prepare(
              `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code)
               VALUES (?, ?, ?, ?, 'student', ?, ?)`
            )
            .run(
              pgUser.name,
              pgUser.email,
              pgUser.phone,
              pgUser.passwordHash,
              restoredType,
              restoredCode
            );
          const restoredId = Number(ins.lastInsertRowid);
          const row = db
            .prepare('SELECT created_at FROM users WHERE id = ?')
            .get(restoredId) as { created_at: string } | undefined;
          user = {
            id: restoredId,
            name: pgUser.name,
            email: pgUser.email,
            phone: pgUser.phone,
            password_hash: pgUser.passwordHash,
            role: 'student',
            student_type: restoredType,
            student_id_code: restoredCode,
            created_at: row?.created_at || new Date().toISOString(),
          };
        }
      } catch (err) {
        console.error('PostgreSQL student restore warning during login:', err);
      }
    }

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: MSG.INVALID_CREDENTIALS });
      return;
    }

    let studentIdCode = user.student_id_code;
    if (!studentIdCode) {
      studentIdCode = generateNextStudentIdCode(db, 'ST', user.created_at);
      db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(studentIdCode, user.id);
    }

    if (isPostgresConfigured() && user.email) {
      syncStudentAccountToPostgres({
        name: user.name,
        email: user.email,
        phone: user.phone,
        passwordHash: user.password_hash,
        role: 'student',
        studentType: user.student_type,
        studentIdCode,
      }).catch((err) => {
        console.error('PostgreSQL student login backup warning:', err);
      });
    }

    const sessionId = generateSessionId();
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 200);
    const ipAddress = String(req.ip || req.socket.remoteAddress || '').slice(0, 64);

    db.prepare(
      `INSERT INTO student_sessions (user_id, token_id, user_agent, ip_address, is_active)
       VALUES (?, ?, ?, ?, 1)`
    ).run(user.id, sessionId, userAgent, ipAddress);

    const token = signToken({
      userId: user.id,
      role: 'student',
      sessionId,
      email: user.email || undefined,
    });
    setSessionCookie(res, token);

    const membership = db
      .prepare(
        `SELECT id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at
         FROM memberships
         WHERE user_id = ? AND status = 'active' AND datetime(expires_at) > datetime('now')`
      )
      .get(user.id) as
      | {
          id: number;
          membership_code: string;
          status: string;
          total_hours: number;
          remaining_hours: number;
          issued_at: string;
          expires_at: string;
        }
      | undefined;

    const progressRow = db
      .prepare('SELECT AVG(progress_pct) AS avgPct FROM enrollments WHERE user_id = ?')
      .get(user.id) as { avgPct: number | null } | undefined;
    const courseProgressPct =
      progressRow?.avgPct !== null && progressRow?.avgPct !== undefined
        ? Math.round(progressRow.avgPct)
        : 0;
    const idCardRow = db
      .prepare('SELECT id FROM student_id_cards WHERE user_id = ?')
      .get(user.id) as { id: number } | undefined;

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        studentType: user.student_type,
        studentIdCode,
        courseProgressPct,
        hasIdCard: Boolean(idCardRow),
        createdAt: user.created_at,
      },
      hasActiveMembership: Boolean(membership),
      membership: membership
        ? {
            id: membership.id,
            membershipCode: membership.membership_code,
            status: membership.status,
            totalHours: membership.total_hours,
            remainingHours: membership.remaining_hours,
            issuedAt: membership.issued_at,
            expiresAt: membership.expires_at,
          }
        : null,
    });
  });

  app.get('/api/auth/admin-status', async (_req, res) => {
    const envAdmin = getEnvAdminConfig();
    const smsConfigured = Boolean(getSmsGatewayConfig());
    if (envAdmin) {
      res.json({
        setupRequired: false,
        envConfigured: true,
        officialAdminEmail: envAdmin.email.toLowerCase(),
        smsConfigured,
        hasRecoveryKey: false,
        maskedRecoveryPhone: null,
      });
      return;
    }
    const db = getDb();
    let adminRow = db
      .prepare(
        `SELECT u.id, arc.recovery_phone, arc.recovery_key_hash
         FROM users u
         LEFT JOIN admin_recovery_config arc ON arc.admin_user_id = u.id
         WHERE u.role = 'admin'
         LIMIT 1`
      )
      .get() as
      | { id: number; recovery_phone: string | null; recovery_key_hash: string | null }
      | undefined;

    let setupRequired = !adminRow;
    if (!adminRow && isPostgresConfigured()) {
      try {
        const pgAdmin = await getPostgresUserByEmail(OFFICIAL_ADMIN_EMAIL);
        if (pgAdmin && pgAdmin.role === 'admin' && pgAdmin.passwordHash) {
          setupRequired = false;
        }
      } catch (err) {
        console.error('PostgreSQL admin status check warning:', err);
      }
    }

    res.json({
      setupRequired,
      envConfigured: false,
      officialAdminEmail: OFFICIAL_ADMIN_EMAIL,
      smsConfigured,
      hasRecoveryKey: Boolean(adminRow?.recovery_key_hash),
      maskedRecoveryPhone: maskPhone(adminRow?.recovery_phone),
    });
  });

  app.post('/api/auth/admin-setup', async (req, res) => {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(409).json({ error: MSG.ADMIN_ENV_MANAGED });
      return;
    }

    const db = getDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (email !== OFFICIAL_ADMIN_EMAIL) {
      res.status(403).json({ error: MSG.ADMIN_EMAIL_LOCKED });
      return;
    }
    if (name.length < 2) {
      res.status(400).json({ error: MSG.NAME_REQUIRED });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const adminPasswordHash = hashPassword(password);

    if (isPostgresConfigured()) {
      try {
        const existingPgAdmin = await getPostgresUserByEmail(OFFICIAL_ADMIN_EMAIL);
        if (existingPgAdmin) {
          res.status(409).json({ error: MSG.ADMIN_ALREADY_CLAIMED });
          return;
        }
        await syncStudentAccountToPostgres({
          name,
          email: OFFICIAL_ADMIN_EMAIL,
          phone: null,
          passwordHash: adminPasswordHash,
          role: 'admin',
          studentType: 'in_person',
        });
      } catch (err) {
        console.error('PostgreSQL admin setup sync failed:', err);
        res.status(503).json({
          error: 'Unable to save Admin account right now. Please try again in a moment.',
        });
        return;
      }
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const existingAdmin = db
        .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'")
        .get() as { cnt: number };
      if (existingAdmin.cnt > 0) {
        db.exec('ROLLBACK');
        res.status(409).json({ error: MSG.ADMIN_ALREADY_CLAIMED });
        return;
      }

      const duplicateEmail = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)')
        .get(OFFICIAL_ADMIN_EMAIL) as { id: number } | undefined;
      if (duplicateEmail) {
        db.exec('ROLLBACK');
        res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
        return;
      }

      const recoveryKey = generateRecoveryKey();
      const result = db
        .prepare(
          `INSERT INTO users (name, email, phone, password_hash, role, student_type)
           VALUES (?, ?, NULL, ?, 'admin', 'in_person')`
        )
        .run(name, OFFICIAL_ADMIN_EMAIL, adminPasswordHash);

      const adminId = Number(result.lastInsertRowid);
      db.prepare(
        `INSERT INTO admin_recovery_config (admin_user_id, recovery_phone, recovery_key_hash, failed_reset_attempts)
         VALUES (?, ?, ?, 0)`
      ).run(adminId, phone, hashPassword(recoveryKey));

      db.exec('COMMIT');

      const token = signToken({ userId: adminId, role: 'admin', email: OFFICIAL_ADMIN_EMAIL });
      setSessionCookie(res, token);

      res.status(201).json({
        token,
        recoveryKey,
        recoveryPhone: phone,
        user: {
          id: adminId,
          name,
          email: OFFICIAL_ADMIN_EMAIL,
          role: 'admin',
        },
      });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.post('/api/auth/admin-login', async (req, res) => {
    const db = getDb();
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(401).json({ error: MSG.INVALID_CREDENTIALS });
      return;
    }

    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      const emailMatches = safeTimingEqual(email, envAdmin.email.toLowerCase());
      const passMatches = safeTimingEqual(password, envAdmin.password);
      if (!emailMatches || !passMatches) {
        res.status(401).json({ error: MSG.INVALID_CREDENTIALS });
        return;
      }

      let adminRow = db
        .prepare("SELECT id, name, email, role FROM users WHERE LOWER(email) = LOWER(?) AND role = 'admin'")
        .get(envAdmin.email) as { id: number; name: string; email: string; role: 'admin' } | undefined;

      if (!adminRow) {
        const resInsert = db
          .prepare(
            `INSERT INTO users (name, email, phone, password_hash, role, student_type)
             VALUES ('Institute Admin', ?, NULL, ?, 'admin', 'in_person')`
          )
          .run(envAdmin.email.toLowerCase(), hashPassword(envAdmin.password));
        adminRow = {
          id: Number(resInsert.lastInsertRowid),
          name: 'Institute Admin',
          email: envAdmin.email.toLowerCase(),
          role: 'admin',
        };
      }

      const token = signToken({ userId: adminRow.id, role: 'admin', email: adminRow.email });
      setSessionCookie(res, token);
      res.json({
        token,
        user: adminRow,
      });
      return;
    }

    if (email !== OFFICIAL_ADMIN_EMAIL) {
      res.status(403).json({ error: MSG.ADMIN_EMAIL_LOCKED });
      return;
    }

    let admin = db
      .prepare(
        `SELECT id, name, email, password_hash, role
         FROM users WHERE LOWER(email) = LOWER(?) AND role = 'admin'`
      )
      .get(OFFICIAL_ADMIN_EMAIL) as
      | { id: number; name: string; email: string; password_hash: string; role: 'admin' }
      | undefined;

    if (!admin && isPostgresConfigured()) {
      try {
        const pgAdmin = await getPostgresUserByEmail(OFFICIAL_ADMIN_EMAIL);
        if (pgAdmin && pgAdmin.role === 'admin' && pgAdmin.passwordHash) {
          const ins = db
            .prepare(
              `INSERT INTO users (name, email, phone, password_hash, role, student_type)
               VALUES (?, ?, NULL, ?, 'admin', 'in_person')`
            )
            .run(pgAdmin.name, OFFICIAL_ADMIN_EMAIL, pgAdmin.passwordHash);
          admin = {
            id: Number(ins.lastInsertRowid),
            name: pgAdmin.name,
            email: OFFICIAL_ADMIN_EMAIL,
            password_hash: pgAdmin.passwordHash,
            role: 'admin',
          };
        }
      } catch (err) {
        console.error('PostgreSQL admin restore warning during login:', err);
      }
    }

    if (!admin) {
      res.status(409).json({
        code: 'ADMIN_NOT_INITIALIZED',
        error:
          'No saved Admin password was found in this deployment database. Please complete First-Time Admin Setup once, or set ADMIN_EMAIL and ADMIN_PASSWORD in your hosting Environment Variables so it stays saved permanently after every deploy. / ఈ డిప్లాయ్‌మెంట్ డేటాబేస్‌లో సేవ్ చేసిన అడ్మిన్ పాస్‌వర్డ్ కనిపించలేదు. దయచేసి ఒక్కసారి ఫస్ట్-టైం సెటప్ చేయండి లేదా ప్రతి డిప్లాయ్ తర్వాత మళ్ళీ అడగకుండా ఉండటానికి హోస్టింగ్ Environment Variables లో ADMIN_EMAIL మరియు ADMIN_PASSWORD సేవ్ చేయండి.',
      });
      return;
    }

    if (!verifyPassword(password, admin.password_hash)) {
      res.status(401).json({ error: MSG.INVALID_CREDENTIALS });
      return;
    }

    if (isPostgresConfigured()) {
      syncStudentAccountToPostgres({
        name: admin.name,
        email: admin.email,
        phone: null,
        passwordHash: admin.password_hash,
        role: 'admin',
        studentType: 'in_person',
      }).catch((err) => {
        console.error('PostgreSQL admin login backup warning:', err);
      });
    }

    const token = signToken({ userId: admin.id, role: 'admin', email: admin.email });
    setSessionCookie(res, token);
    res.json({
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
      },
    });
  });

  app.post('/api/auth/admin-forgot-request', async (req, res) => {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(409).json({ error: MSG.ADMIN_ENV_MANAGED });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';

    if (email !== OFFICIAL_ADMIN_EMAIL) {
      res.status(403).json({ error: MSG.ADMIN_EMAIL_LOCKED });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }

    const db = getDb();
    const admin = db
      .prepare(
        `SELECT u.id, arc.recovery_phone
         FROM users u
         LEFT JOIN admin_recovery_config arc ON arc.admin_user_id = u.id
         WHERE u.role = 'admin' AND LOWER(u.email) = LOWER(?)
         LIMIT 1`
      )
      .get(OFFICIAL_ADMIN_EMAIL) as
      | { id: number; recovery_phone: string | null }
      | undefined;

    if (!admin || !admin.recovery_phone || !safeTimingEqual(phone, admin.recovery_phone)) {
      res.status(400).json({ error: MSG.ADMIN_PHONE_MISMATCH });
      return;
    }

    const rateKey = `admin_otp:${req.ip || 'local'}`;
    const now = Date.now();
    const entry = otpRateMap.get(rateKey);
    if (entry && now - entry.lastSentAt < 30_000) {
      res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
      return;
    }
    if (entry && now - entry.windowStart < 15 * 60_000 && entry.count >= 5) {
      res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
      return;
    }

    if (!getSmsGatewayConfig()) {
      res.status(503).json({ error: MSG.SMS_GATEWAY_NOT_CONFIGURED });
      return;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashPassword(otp);

    db.prepare(
      `UPDATE admin_password_resets
       SET used_at = datetime('now')
       WHERE admin_user_id = ? AND used_at IS NULL`
    ).run(admin.id);

    db.prepare(
      `INSERT INTO admin_password_resets (admin_user_id, phone, otp_hash, expires_at)
       VALUES (?, ?, ?, datetime('now', '+10 minutes'))`
    ).run(admin.id, phone, otpHash);

    try {
      const sent = await sendAdminOtpSms(phone, otp);
      if (!sent) {
        res.status(502).json({ error: MSG.SERVER_ERROR });
        return;
      }
    } catch {
      res.status(502).json({ error: MSG.SERVER_ERROR });
      return;
    }

    if (!entry || now - entry.windowStart >= 15 * 60_000) {
      otpRateMap.set(rateKey, { count: 1, lastSentAt: now, windowStart: now });
    } else {
      otpRateMap.set(rateKey, {
        count: entry.count + 1,
        lastSentAt: now,
        windowStart: entry.windowStart,
      });
    }

    res.json({
      ok: true,
      maskedPhone: maskPhone(phone),
      message: bi(
        `A 6-digit verification code has been sent to ${maskPhone(phone)}.`,
        `${maskPhone(phone)} నంబర్‌కు 6 అంకెల OTP పంపబడింది.`
      ),
    });
  });

  app.get('/api/auth/student-recovery-status', (_req, res) => {
    res.json({
      emailConfigured: Boolean(getEmailGatewayConfig()),
      smsConfigured: Boolean(getSmsGatewayConfig()),
    });
  });

  app.post('/api/auth/student-forgot-email-request', async (req, res) => {
    const rawEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim()
        : typeof req.body?.identifier === 'string'
          ? req.body.identifier.trim()
          : '';
    const email = rawEmail.toLowerCase();

    if (!email) {
      res.status(400).json({ error: MSG.STUDENT_EMAIL_REQUIRED });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }

    const ipRateKey = `stu_email_otp:${req.ip || 'local'}`;
    const addrRateKey = `stu_email_addr:${email}`;
    const now = Date.now();
    for (const key of [ipRateKey, addrRateKey]) {
      const entry = otpRateMap.get(key);
      if (entry && now - entry.lastSentAt < 30_000) {
        res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
        return;
      }
      if (entry && now - entry.windowStart < 15 * 60_000 && entry.count >= 5) {
        res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
        return;
      }
    }

    if (!getEmailGatewayConfig()) {
      res.status(503).json({ error: MSG.EMAIL_GATEWAY_NOT_CONFIGURED });
      return;
    }

    const db = getDb();
    const student = db
      .prepare(
        "SELECT id, name, email FROM users WHERE role = 'student' AND LOWER(TRIM(email)) = LOWER(?) LIMIT 1"
      )
      .get(email) as { id: number; name: string; email: string } | undefined;

    for (const key of [ipRateKey, addrRateKey]) {
      const entry = otpRateMap.get(key);
      if (!entry || now - entry.windowStart >= 15 * 60_000) {
        otpRateMap.set(key, { count: 1, lastSentAt: now, windowStart: now });
      } else {
        otpRateMap.set(key, {
          count: entry.count + 1,
          lastSentAt: now,
          windowStart: entry.windowStart,
        });
      }
    }

    if (!student || !student.email || !isValidEmail(student.email)) {
      res.status(400).json({ error: MSG.STUDENT_EMAIL_NOT_FOUND });
      return;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashPassword(otp);

    db.prepare(
      `UPDATE student_password_resets
       SET used_at = datetime('now')
       WHERE user_id = ? AND channel = 'email' AND used_at IS NULL`
    ).run(student.id);

    const ins = db
      .prepare(
        `INSERT INTO student_password_resets (user_id, phone, email, channel, otp_hash, expires_at)
         VALUES (?, '', ?, 'email', ?, datetime('now', '+10 minutes'))`
      )
      .run(student.id, student.email.toLowerCase(), otpHash);
    const resetId = Number(ins.lastInsertRowid);

    try {
      const result = await sendPasswordResetEmail(student.email, otp, student.name);
      if (!result.ok) {
        db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
          resetId
        );
        res.status(502).json({ error: result.error || MSG.EMAIL_SEND_FAILED });
        return;
      }
    } catch {
      db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
        resetId
      );
      res.status(502).json({ error: MSG.EMAIL_SEND_FAILED });
      return;
    }

    const masked = maskEmail(student.email) || student.email;
    res.json({
      ok: true,
      maskedEmail: masked,
      message: bi(
        `A 6-digit password reset code has been sent to ${masked}. Check your inbox (and spam folder).`,
        `${masked} ఇమెయిల్‌కు 6 అంకెల పాస్‌వర్డ్ రీసెట్ కోడ్ పంపబడింది. మీ ఇన్‌బాక్స్ (లేదా స్పామ్ ఫోల్డర్) చూడండి.`
      ),
    });
  });

  app.post('/api/auth/student-forgot-email-verify', (req, res) => {
    const rawEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim()
        : typeof req.body?.identifier === 'string'
          ? req.body.identifier.trim()
          : '';
    const email = rawEmail.toLowerCase();
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!email) {
      res.status(400).json({ error: MSG.STUDENT_EMAIL_REQUIRED });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const db = getDb();
    const student = db
      .prepare(
        "SELECT id, email, phone FROM users WHERE role = 'student' AND LOWER(email) = LOWER(?) LIMIT 1"
      )
      .get(email) as { id: number; email: string; phone: string | null } | undefined;

    if (!student || !student.email) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }

    const resetRow = db
      .prepare(
        `SELECT id, otp_hash, attempts
         FROM student_password_resets
         WHERE user_id = ? AND channel = 'email' AND LOWER(email) = LOWER(?)
           AND used_at IS NULL AND datetime(expires_at) > datetime('now')
         ORDER BY id DESC
         LIMIT 1`
      )
      .get(student.id, student.email) as
      | { id: number; otp_hash: string; attempts: number }
      | undefined;

    if (!resetRow) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (resetRow.attempts >= 5) {
      res.status(429).json({ error: MSG.OTP_TOO_MANY_ATTEMPTS });
      return;
    }
    if (!verifyPassword(otp, resetRow.otp_hash)) {
      db.prepare('UPDATE student_password_resets SET attempts = attempts + 1 WHERE id = ?').run(
        resetRow.id
      );
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }

    const nextPasswordHash = hashPassword(newPassword);
    db.exec('BEGIN');
    try {
      db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
        resetRow.id
      );
      db.prepare(
        'UPDATE users SET password_hash = ?, reset_requested_at = NULL WHERE id = ?'
      ).run(nextPasswordHash, student.id);
      db.prepare(
        "UPDATE student_sessions SET is_active = 0, logged_out_at = COALESCE(logged_out_at, datetime('now')) WHERE user_id = ? AND is_active = 1"
      ).run(student.id);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    if (isPostgresConfigured()) {
      updatePostgresStudentPassword(student.email, student.phone ?? null, nextPasswordHash).catch(
        (err) => {
          console.error('PostgreSQL email reset password sync warning:', err);
        }
      );
    }

    res.json({ ok: true, message: MSG.STUDENT_PASSWORD_RESET_DONE });
  });

  app.post('/api/auth/student-forgot-request', async (req, res) => {
    const identifierRaw =
      typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    if (!identifierRaw) {
      res.status(400).json({ error: MSG.FIELD_REQUIRED });
      return;
    }

    const isEmail = identifierRaw.includes('@');
    const normalizedEmail = isEmail ? identifierRaw.toLowerCase() : '';
    const normalizedPhone = !isEmail ? normalizePhone(identifierRaw) : '';
    if (isEmail && !isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!isEmail && !isValidPhone(normalizedPhone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }

    const rateKey = `stu_otp:${req.ip || 'local'}`;
    const now = Date.now();
    const entry = otpRateMap.get(rateKey);
    if (entry && now - entry.lastSentAt < 30_000) {
      res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
      return;
    }
    if (entry && now - entry.windowStart < 15 * 60_000 && entry.count >= 5) {
      res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
      return;
    }

    if (!getSmsGatewayConfig()) {
      res.status(503).json({ error: MSG.SMS_GATEWAY_NOT_CONFIGURED });
      return;
    }

    const db = getDb();
    const student = db
      .prepare(
        isEmail
          ? "SELECT id, phone FROM users WHERE role = 'student' AND LOWER(email) = LOWER(?) LIMIT 1"
          : "SELECT id, phone FROM users WHERE role = 'student' AND phone = ? LIMIT 1"
      )
      .get(isEmail ? normalizedEmail : normalizedPhone) as
      | { id: number; phone: string | null }
      | undefined;

    if (!entry || now - entry.windowStart >= 15 * 60_000) {
      otpRateMap.set(rateKey, { count: 1, lastSentAt: now, windowStart: now });
    } else {
      otpRateMap.set(rateKey, {
        count: entry.count + 1,
        lastSentAt: now,
        windowStart: entry.windowStart,
      });
    }

    if (!student || !student.phone || !isValidPhone(student.phone)) {
      res.status(400).json({
        error: bi(
          'No student account with a valid registered 10-digit mobile number was found.',
          'సరైన 10 అంకెల మొబైల్ నంబర్ ఉన్న విద్యార్థి ఖాతా కనుగొనబడలేదు.'
        ),
      });
      return;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashPassword(otp);

    db.prepare(
      `UPDATE student_password_resets
       SET used_at = datetime('now')
       WHERE user_id = ? AND channel = 'sms' AND used_at IS NULL`
    ).run(student.id);

    const ins = db
      .prepare(
        `INSERT INTO student_password_resets (user_id, phone, channel, otp_hash, expires_at)
         VALUES (?, ?, 'sms', ?, datetime('now', '+10 minutes'))`
      )
      .run(student.id, student.phone, otpHash);
    const resetId = Number(ins.lastInsertRowid);

    try {
      const sent = await sendOtpSms(student.phone, otp, 'Student');
      if (!sent) {
        db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
          resetId
        );
        res.status(502).json({ error: MSG.SERVER_ERROR });
        return;
      }
    } catch {
      db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
        resetId
      );
      res.status(502).json({ error: MSG.SERVER_ERROR });
      return;
    }

    res.json({
      ok: true,
      maskedPhone: maskPhone(student.phone),
      message: bi(
        `A 6-digit verification code has been sent to ${maskPhone(student.phone)}.`,
        `${maskPhone(student.phone)} నంబర్‌కు 6 అంకెల OTP పంపబడింది.`
      ),
    });
  });

  app.post('/api/auth/student-forgot-verify', (req, res) => {
    const identifierRaw =
      typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!identifierRaw) {
      res.status(400).json({ error: MSG.FIELD_REQUIRED });
      return;
    }
    const isEmail = identifierRaw.includes('@');
    const normalizedEmail = isEmail ? identifierRaw.toLowerCase() : '';
    const normalizedPhone = !isEmail ? normalizePhone(identifierRaw) : '';
    if (isEmail && !isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!isEmail && !isValidPhone(normalizedPhone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const db = getDb();
    const student = db
      .prepare(
        isEmail
          ? "SELECT id, email, phone FROM users WHERE role = 'student' AND LOWER(email) = LOWER(?) LIMIT 1"
          : "SELECT id, email, phone FROM users WHERE role = 'student' AND phone = ? LIMIT 1"
      )
      .get(isEmail ? normalizedEmail : normalizedPhone) as
      | { id: number; email: string | null; phone: string | null }
      | undefined;

    if (!student || !student.phone) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }

    const resetRow = db
      .prepare(
        `SELECT id, otp_hash, attempts
         FROM student_password_resets
         WHERE user_id = ? AND channel = 'sms' AND phone = ?
           AND used_at IS NULL AND datetime(expires_at) > datetime('now')
         ORDER BY id DESC
         LIMIT 1`
      )
      .get(student.id, student.phone) as
      | { id: number; otp_hash: string; attempts: number }
      | undefined;

    if (!resetRow) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (resetRow.attempts >= 5) {
      res.status(429).json({ error: MSG.OTP_TOO_MANY_ATTEMPTS });
      return;
    }
    if (!verifyPassword(otp, resetRow.otp_hash)) {
      db.prepare('UPDATE student_password_resets SET attempts = attempts + 1 WHERE id = ?').run(
        resetRow.id
      );
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }

    const nextPasswordHashSms = hashPassword(newPassword);
    db.exec('BEGIN');
    try {
      db.prepare("UPDATE student_password_resets SET used_at = datetime('now') WHERE id = ?").run(
        resetRow.id
      );
      db.prepare(
        'UPDATE users SET password_hash = ?, reset_requested_at = NULL WHERE id = ?'
      ).run(nextPasswordHashSms, student.id);
      db.prepare(
        "UPDATE student_sessions SET is_active = 0, logged_out_at = COALESCE(logged_out_at, datetime('now')) WHERE user_id = ? AND is_active = 1"
      ).run(student.id);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    if (isPostgresConfigured()) {
      updatePostgresStudentPassword(student.email ?? null, student.phone, nextPasswordHashSms).catch(
        (err) => {
          console.error('PostgreSQL SMS reset password sync warning:', err);
        }
      );
    }

    res.json({ ok: true, message: MSG.STUDENT_PASSWORD_RESET_DONE });
  });

  app.post('/api/auth/admin-forgot-verify', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(409).json({ error: MSG.ADMIN_ENV_MANAGED });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (email !== OFFICIAL_ADMIN_EMAIL) {
      res.status(403).json({ error: MSG.ADMIN_EMAIL_LOCKED });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const db = getDb();
    const admin = db
      .prepare(
        `SELECT u.id, arc.recovery_phone
         FROM users u
         LEFT JOIN admin_recovery_config arc ON arc.admin_user_id = u.id
         WHERE u.role = 'admin' AND LOWER(u.email) = LOWER(?)
         LIMIT 1`
      )
      .get(OFFICIAL_ADMIN_EMAIL) as
      | { id: number; recovery_phone: string | null }
      | undefined;

    if (!admin || !admin.recovery_phone || !safeTimingEqual(phone, admin.recovery_phone)) {
      res.status(400).json({ error: MSG.ADMIN_PHONE_MISMATCH });
      return;
    }

    const resetRow = db
      .prepare(
        `SELECT id, otp_hash, attempts
         FROM admin_password_resets
         WHERE admin_user_id = ?
           AND phone = ?
           AND used_at IS NULL
           AND datetime(expires_at) > datetime('now')
         ORDER BY id DESC
         LIMIT 1`
      )
      .get(admin.id, phone) as { id: number; otp_hash: string; attempts: number } | undefined;

    if (!resetRow) {
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }
    if (resetRow.attempts >= 5) {
      res.status(429).json({ error: MSG.OTP_TOO_MANY_ATTEMPTS });
      return;
    }

    if (!verifyPassword(otp, resetRow.otp_hash)) {
      db.prepare('UPDATE admin_password_resets SET attempts = attempts + 1 WHERE id = ?').run(
        resetRow.id
      );
      res.status(400).json({ error: MSG.OTP_INVALID_OR_EXPIRED });
      return;
    }

    const nextAdminPasswordHash = hashPassword(newPassword);
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare("UPDATE admin_password_resets SET used_at = datetime('now') WHERE id = ?").run(
        resetRow.id
      );
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        nextAdminPasswordHash,
        admin.id
      );
      db.exec('COMMIT');

      if (isPostgresConfigured()) {
        syncStudentAccountToPostgres({
          name: 'Institute Admin',
          email: OFFICIAL_ADMIN_EMAIL,
          phone: null,
          passwordHash: nextAdminPasswordHash,
          role: 'admin',
          studentType: 'in_person',
        }).catch((err) => {
          console.error('PostgreSQL admin password reset sync warning:', err);
        });
      }

      res.json({
        ok: true,
        message: bi(
          'Admin password updated successfully. You can now sign in with your new password.',
          'అడ్మిన్ పాస్‌వర్డ్ విజయవంతంగా మార్చబడింది. ఇప్పుడు కొత్త పాస్‌వర్డ్‌తో లాగిన్ అవ్వండి.'
        ),
      });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.post('/api/auth/admin-forgot-recovery-reset', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      res.status(409).json({ error: MSG.ADMIN_ENV_MANAGED });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const recoveryKey =
      typeof req.body?.recoveryKey === 'string' ? normalizeRecoveryKey(req.body.recoveryKey) : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (email !== OFFICIAL_ADMIN_EMAIL) {
      res.status(403).json({ error: MSG.ADMIN_EMAIL_LOCKED });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (recoveryKey.length < 10) {
      res.status(400).json({ error: MSG.RECOVERY_KEY_INVALID });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const rateKey = `admin_rec:${req.ip || 'local'}`;
    const now = Date.now();
    const rateEntry = otpRateMap.get(rateKey);
    if (rateEntry && now - rateEntry.windowStart < 15 * 60_000 && rateEntry.count >= 8) {
      res.status(429).json({ error: MSG.OTP_RATE_LIMITED });
      return;
    }

    const db = getDb();
    const admin = db
      .prepare(
        `SELECT u.id, arc.recovery_phone, arc.recovery_key_hash, arc.failed_reset_attempts
         FROM users u
         LEFT JOIN admin_recovery_config arc ON arc.admin_user_id = u.id
         WHERE u.role = 'admin' AND LOWER(u.email) = LOWER(?)
         LIMIT 1`
      )
      .get(OFFICIAL_ADMIN_EMAIL) as
      | {
          id: number;
          recovery_phone: string | null;
          recovery_key_hash: string | null;
          failed_reset_attempts: number;
        }
      | undefined;

    if (!admin || !admin.recovery_phone || !admin.recovery_key_hash) {
      res.status(400).json({ error: MSG.RECOVERY_KEY_INVALID });
      return;
    }

    if (
      !safeTimingEqual(phone, admin.recovery_phone) ||
      !verifyPassword(recoveryKey, admin.recovery_key_hash)
    ) {
      db.prepare(
        'UPDATE admin_recovery_config SET failed_reset_attempts = failed_reset_attempts + 1 WHERE admin_user_id = ?'
      ).run(admin.id);
      if (!rateEntry || now - rateEntry.windowStart >= 15 * 60_000) {
        otpRateMap.set(rateKey, { count: 1, lastSentAt: now, windowStart: now });
      } else {
        otpRateMap.set(rateKey, {
          count: rateEntry.count + 1,
          lastSentAt: now,
          windowStart: rateEntry.windowStart,
        });
      }
      res.status(400).json({ error: MSG.RECOVERY_KEY_INVALID });
      return;
    }

    const nextRecoveryKey = generateRecoveryKey();
    const nextAdminRecoveryHash = hashPassword(newPassword);
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        nextAdminRecoveryHash,
        admin.id
      );
      if (isPostgresConfigured()) {
        syncStudentAccountToPostgres({
          name: 'Institute Admin',
          email: OFFICIAL_ADMIN_EMAIL,
          phone: null,
          passwordHash: nextAdminRecoveryHash,
          role: 'admin',
          studentType: 'in_person',
        }).catch((err) => {
          console.error('PostgreSQL admin recovery password reset sync warning:', err);
        });
      }
      db.prepare(
        `UPDATE admin_recovery_config
         SET recovery_key_hash = ?, failed_reset_attempts = 0, updated_at = datetime('now')
         WHERE admin_user_id = ?`
      ).run(hashPassword(nextRecoveryKey), admin.id);
      db.exec('COMMIT');

      res.json({
        ok: true,
        newRecoveryKey: nextRecoveryKey,
        message: bi(
          'Admin password reset successfully! Save your new Mobile Recovery Key shown below.',
          'అడ్మిన్ పాస్‌వర్డ్ విజయవంతంగా మార్చబడింది! క్రింద ఉన్న కొత్త రికవరీ కీని సేవ్ చేసుకోండి.'
        ),
      });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (req.auth?.role === 'student' && req.auth.sessionId) {
      db.prepare(
        `INSERT INTO student_sessions (user_id, token_id, user_agent, ip_address, is_active, logged_out_at)
         VALUES (?, ?, '', '', 0, datetime('now'))
         ON CONFLICT(token_id) DO UPDATE
         SET is_active = 0, logged_out_at = datetime('now')
         WHERE student_sessions.user_id = excluded.user_id`
      ).run(req.auth.userId, req.auth.sessionId);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.post('/api/auth/heartbeat', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (req.auth?.sessionId) {
      const updated = db
        .prepare(
          `UPDATE student_sessions
           SET last_heartbeat_at = datetime('now')
           WHERE token_id = ? AND user_id = ? AND is_active = 1`
        )
        .run(req.auth.sessionId, req.auth.userId);
      if (updated.changes === 0) {
        const userAgent = String(req.headers['user-agent'] || '').slice(0, 200);
        const ipAddress = String(req.ip || req.socket.remoteAddress || '').slice(0, 64);
        db.prepare(
          `INSERT OR IGNORE INTO student_sessions (user_id, token_id, user_agent, ip_address, is_active)
           VALUES (?, ?, ?, ?, 1)`
        ).run(req.auth.userId, req.auth.sessionId, userAgent, ipAddress);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, name, email, phone, role, student_type, student_id_code, created_at
         FROM users WHERE id = ?`
      )
      .get(req.auth!.userId) as
      | {
          id: number;
          name: string;
          email: string | null;
          phone: string | null;
          role: 'student' | 'admin';
          student_type: 'online' | 'in_person';
          student_id_code: string | null;
          created_at: string;
        }
      | undefined;

    if (!user) {
      res.status(401).json({ error: MSG.SESSION_EXPIRED });
      return;
    }

    let studentIdCode = user.student_id_code;
    let membership = null;
    if (user.role === 'student') {
      if (!studentIdCode) {
        studentIdCode = generateNextStudentIdCode(db, 'ST', user.created_at);
        db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(studentIdCode, user.id);
      }
      const memRow = db
        .prepare(
          `SELECT id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at
           FROM memberships WHERE user_id = ?`
        )
        .get(user.id) as
        | {
            id: number;
            membership_code: string;
            status: string;
            total_hours: number;
            remaining_hours: number;
            issued_at: string;
            expires_at: string;
          }
        | undefined;
      if (memRow) {
        membership = {
          id: memRow.id,
          membershipCode: memRow.membership_code,
          status: memRow.status,
          totalHours: memRow.total_hours,
          remainingHours: memRow.remaining_hours,
          issuedAt: memRow.issued_at,
          expiresAt: memRow.expires_at,
        };
      }
    }

    let courseProgressPct = 0;
    let hasIdCard = false;
    if (user.role === 'student') {
      const progressRow = db
        .prepare('SELECT AVG(progress_pct) AS avgPct FROM enrollments WHERE user_id = ?')
        .get(user.id) as { avgPct: number | null } | undefined;
      courseProgressPct =
        progressRow?.avgPct !== null && progressRow?.avgPct !== undefined
          ? Math.round(progressRow.avgPct)
          : 0;
      const idCardRow = db
        .prepare('SELECT id FROM student_id_cards WHERE user_id = ?')
        .get(user.id) as { id: number } | undefined;
      hasIdCard = Boolean(idCardRow);
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        studentType: user.student_type,
        studentIdCode,
        courseProgressPct,
        hasIdCard,
        createdAt: user.created_at,
      },
      membership,
    });
  });

  // ==========================================
  // STUDENT ROUTES
  // ==========================================
  app.get('/api/student/dashboard', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.userId;

    const student = db
      .prepare('SELECT id, name, email, phone, student_type, student_id_code, created_at FROM users WHERE id = ?')
      .get(userId) as {
      id: number;
      name: string;
      email: string | null;
      phone: string | null;
      student_type: string;
      student_id_code: string | null;
      created_at: string;
    };

    let studentIdCode = student.student_id_code;
    if (!studentIdCode) {
      studentIdCode = generateNextStudentIdCode(db, 'ST', student.created_at);
      db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(studentIdCode, student.id);
    }

    const enrollments = db
      .prepare(
        `SELECT e.id, e.course_id, e.original_fee, e.discount_amount, e.paid_fee, e.progress_pct,
                e.completed_modules_json, e.enrolled_at,
                c.slug, c.name AS course_name, c.duration, c.mode, c.syllabus_json
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         WHERE e.user_id = ?
         ORDER BY e.enrolled_at DESC`
      )
      .all(userId) as Array<{
      id: number;
      course_id: number;
      original_fee: number;
      discount_amount: number;
      paid_fee: number;
      progress_pct: number;
      completed_modules_json: string;
      enrolled_at: string;
      slug: string;
      course_name: string;
      duration: string;
      mode: string;
      syllabus_json: string;
    }>;

    const membership = db
      .prepare(
        `SELECT id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at
         FROM memberships WHERE user_id = ?`
      )
      .get(userId) as
      | {
          id: number;
          membership_code: string;
          status: string;
          total_hours: number;
          remaining_hours: number;
          issued_at: string;
          expires_at: string;
        }
      | undefined;

    const hoursLog = membership
      ? (db
          .prepare(
            `SELECT l.id, l.delta_hours, l.previous_hours, l.new_hours, l.reason, l.created_at,
                    u.name AS changed_by_name
             FROM membership_hours_log l
             LEFT JOIN users u ON u.id = l.changed_by_user_id
             WHERE l.membership_id = ?
             ORDER BY l.created_at DESC, l.id DESC`
          )
          .all(membership.id) as Array<{
          id: number;
          delta_hours: number;
          previous_hours: number;
          new_hours: number;
          reason: string;
          created_at: string;
          changed_by_name: string | null;
        }>)
      : [];

    const payments = db
      .prepare(
        `SELECT id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status, created_at
         FROM payments WHERE user_id = ?
         ORDER BY created_at DESC, id DESC`
      )
      .all(userId) as Array<{
      id: number;
      payment_type: string;
      reference_id: number | null;
      amount: number;
      discount_applied: number;
      gateway: string;
      gateway_payment_id: string;
      status: string;
      created_at: string;
    }>;

    const attemptRows = db
      .prepare(
        `SELECT course_id, module_index, score, total_questions, percentage, passed, submitted_at
         FROM module_test_attempts
         WHERE user_id = ?
         ORDER BY course_id ASC, module_index ASC`
      )
      .all(userId) as Array<{
      course_id: number;
      module_index: number;
      score: number;
      total_questions: number;
      percentage: number;
      passed: number;
      submitted_at: string;
    }>;

    const attemptsByCourse = new Map<
      number,
      Array<{
        moduleIndex: number;
        score: number;
        totalQuestions: number;
        percentage: number;
        passed: boolean;
        submittedAt: string;
      }>
    >();
    for (const a of attemptRows) {
      const list = attemptsByCourse.get(a.course_id) || [];
      list.push({
        moduleIndex: a.module_index,
        score: a.score,
        totalQuestions: a.total_questions,
        percentage: a.percentage,
        passed: Boolean(a.passed),
        submittedAt: a.submitted_at,
      });
      attemptsByCourse.set(a.course_id, list);
    }

    const certRows = db
      .prepare(
        `SELECT certificate_code, course_id, student_id_code, student_name, course_name,
                duration, mode, score, total_questions, percentage, grade, issued_at
         FROM course_certificates
         WHERE user_id = ?`
      )
      .all(userId) as unknown as CertificateDbRow[];
    const certsByCourse = new Map<number, CertificateDbRow>();
    for (const cert of certRows) {
      certsByCourse.set(cert.course_id, cert);
    }

    res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        studentType: student.student_type,
        studentIdCode,
        createdAt: student.created_at,
      },
      enrollments: enrollments.map((e) => {
        const parsedSyl = parseSyllabus(e.syllabus_json).map((m, idx) => ({
          ...m,
          level: m.level || MODULE_LEVELS[idx] || 'Intermediate',
        }));
        const courseAttempts = attemptsByCourse.get(e.course_id) || [];
        const avgTestScorePct =
          courseAttempts.length > 0
            ? Math.round(
                courseAttempts.reduce((sum, item) => sum + item.percentage, 0) /
                  courseAttempts.length
              )
            : null;
        const certRow = certsByCourse.get(e.course_id);
        return {
          id: e.id,
          courseId: e.course_id,
          courseSlug: e.slug,
          courseName: e.course_name,
          duration: e.duration,
          mode: e.mode,
          originalFee: e.original_fee,
          discountAmount: e.discount_amount,
          paidFee: e.paid_fee,
          progressPct: e.progress_pct,
          completedModules: parseCompletedModules(e.completed_modules_json),
          syllabus: parsedSyl,
          testsAttempted: courseAttempts.length,
          avgTestScorePct,
          moduleTestAttempts: courseAttempts,
          certificate: certRow ? mapCertificateRow(certRow, e.slug) : null,
          enrolledAt: e.enrolled_at,
        };
      }),
      membership: membership
        ? {
            id: membership.id,
            membershipCode: membership.membership_code,
            status: membership.status,
            totalHours: membership.total_hours,
            remainingHours: membership.remaining_hours,
            issuedAt: membership.issued_at,
            expiresAt: membership.expires_at,
          }
        : null,
      hoursLog: hoursLog.map((h) => ({
        id: h.id,
        deltaHours: h.delta_hours,
        previousHours: h.previous_hours,
        newHours: h.new_hours,
        reason: h.reason,
        changedByName: h.changed_by_name || 'System',
        createdAt: h.created_at,
      })),
      payments: payments.map((p) => ({
        id: p.id,
        paymentType: p.payment_type,
        referenceId: p.reference_id,
        amount: p.amount,
        discountApplied: p.discount_applied,
        gateway: p.gateway,
        gatewayPaymentId: p.gateway_payment_id,
        status: p.status,
        createdAt: p.created_at,
      })),
    });
  });

  // ==========================================
  // STUDENT ID CARD (UNIQUE DB-BACKED ID & BARCODE)
  // ==========================================
  app.get('/api/student-id/next-sequence', (_req, res) => {
    const db = getDb();
    res.json({ nextSequence: getNextStudentIdSequence(db) });
  });

  app.get('/api/student/id-card', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.userId;

    const userRow = db
      .prepare('SELECT id, student_id_code, created_at FROM users WHERE id = ?')
      .get(userId) as { id: number; student_id_code: string | null; created_at: string } | undefined;

    if (!userRow) {
      res.status(401).json({ error: MSG.SESSION_EXPIRED });
      return;
    }

    let studentIdCode = userRow.student_id_code;
    if (!studentIdCode) {
      studentIdCode = generateNextStudentIdCode(db, 'ST', userRow.created_at);
      db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(studentIdCode, userId);
    }

    const cardRow = db
      .prepare(
        `SELECT student_id_code, full_name, course_id, course_name, duration, joining_date, mode, student_phone, updated_at
         FROM student_id_cards WHERE user_id = ?`
      )
      .get(userId) as
      | {
          student_id_code: string;
          full_name: string;
          course_id: number | null;
          course_name: string;
          duration: string;
          joining_date: string;
          mode: 'Online' | 'Offline';
          student_phone: string;
          updated_at: string;
        }
      | undefined;

    res.json({
      studentIdCode: cardRow?.student_id_code || studentIdCode,
      idCard: cardRow
        ? {
            studentIdCode: cardRow.student_id_code,
            name: cardRow.full_name,
            courseId: cardRow.course_id || 0,
            courseName: cardRow.course_name,
            duration: cardRow.duration,
            joiningDate: cardRow.joining_date,
            mode: cardRow.mode,
            studentPhone: cardRow.student_phone,
            updatedAt: cardRow.updated_at,
          }
        : null,
    });
  });

  app.post('/api/student/id-card', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.userId;

    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const courseId = Number(req.body?.courseId);
    const joiningDate =
      typeof req.body?.joiningDate === 'string' ? req.body.joiningDate.trim() : '';
    const mode = req.body?.mode === 'Offline' ? 'Offline' : req.body?.mode === 'Online' ? 'Online' : '';
    const phoneDigits =
      typeof req.body?.studentPhone === 'string' ? req.body.studentPhone.replace(/\D/g, '') : '';

    if (name.length < 2) {
      res.status(400).json({ error: MSG.NAME_REQUIRED });
      return;
    }
    if (!Number.isInteger(courseId) || courseId <= 0) {
      res.status(400).json({ error: bi('Please select a valid course.', 'దయచేసి సరైన కోర్సును ఎంచుకోండి.') });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(joiningDate) || Number.isNaN(Date.parse(joiningDate))) {
      res.status(400).json({
        error: bi('Please select a valid joining date.', 'దయచేసి సరైన జాయినింగ్ తేదీని ఎంచుకోండి.'),
      });
      return;
    }
    if (!mode) {
      res.status(400).json({
        error: bi('Please choose Online or Offline mode.', 'దయచేసి ఆన్‌లైన్ లేదా ఆఫ్‌లైన్ మోడ్ ఎంచుకోండి.'),
      });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }

    const course = db
      .prepare('SELECT id, slug, name, duration FROM courses WHERE id = ?')
      .get(courseId) as { id: number; slug: string; name: string; duration: string } | undefined;

    if (!course) {
      res.status(400).json({ error: bi('Selected course was not found.', 'ఎంచుకున్న కోర్సు కనబడలేదు.') });
      return;
    }

    const formattedPhone =
      phoneDigits.length === 10
        ? phoneDigits
        : phoneDigits.length === 12 && phoneDigits.startsWith('91')
          ? `+91 ${phoneDigits.slice(2, 7)} ${phoneDigits.slice(7)}`
          : `+${phoneDigits}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      const userRow = db
        .prepare('SELECT id, student_id_code FROM users WHERE id = ?')
        .get(userId) as { id: number; student_id_code: string | null } | undefined;
      if (!userRow) {
        db.exec('ROLLBACK');
        res.status(401).json({ error: MSG.SESSION_EXPIRED });
        return;
      }

      const existingCard = db
        .prepare('SELECT student_id_code FROM student_id_cards WHERE user_id = ?')
        .get(userId) as { student_id_code: string } | undefined;

      let seq =
        extractStudentIdSequence(existingCard?.student_id_code) ||
        extractStudentIdSequence(userRow.student_id_code);
      if (seq <= 0) {
        seq = getNextStudentIdSequence(db);
      }

      let finalCode = formatStudentIdCode(seq, course.slug, joiningDate);
      const conflictUser = db
        .prepare('SELECT id FROM users WHERE student_id_code = ? AND id != ?')
        .get(finalCode, userId) as { id: number } | undefined;
      const conflictCard = db
        .prepare('SELECT user_id FROM student_id_cards WHERE student_id_code = ? AND user_id != ?')
        .get(finalCode, userId) as { user_id: number } | undefined;

      if (conflictUser || conflictCard) {
        seq = getNextStudentIdSequence(db);
        finalCode = formatStudentIdCode(seq, course.slug, joiningDate);
      }

      db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(finalCode, userId);

      db.prepare(
        `INSERT INTO student_id_cards
           (user_id, student_id_code, full_name, course_id, course_name, duration, joining_date, mode, student_phone, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(user_id) DO UPDATE SET
           student_id_code = excluded.student_id_code,
           full_name = excluded.full_name,
           course_id = excluded.course_id,
           course_name = excluded.course_name,
           duration = excluded.duration,
           joining_date = excluded.joining_date,
           mode = excluded.mode,
           student_phone = excluded.student_phone,
           updated_at = datetime('now')`
      ).run(userId, finalCode, name, course.id, course.name, course.duration, joiningDate, mode, formattedPhone);

      db.exec('COMMIT');

      res.json({
        studentIdCode: finalCode,
        idCard: {
          studentIdCode: finalCode,
          name,
          courseId: course.id,
          courseName: course.name,
          duration: course.duration,
          joiningDate,
          mode,
          studentPhone: formattedPhone,
          updatedAt: new Date().toISOString(),
        },
      });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  // ==========================================
  // REAL PAYMENT GATEWAY & VERIFICATION ROUTES
  // ==========================================
  app.get('/api/payments/gateway-config', (_req, res) => {
    const db = getDb();
    const rzp = getRazorpayConfig();
    const settings = getPaymentSettings(db);

    res.json({
      razorpayLive: Boolean(rzp),
      razorpayKeyId: rzp ? rzp.keyId : null,
      merchantName: settings.merchant_name || 'SSR Technologies',
      merchantUpiId: settings.merchant_upi_id || '',
      bankAccountName: settings.bank_account_name || 'SSR Technologies',
      bankAccountNumber: settings.bank_account_number || '',
      bankIfsc: settings.bank_ifsc || '',
      bankName: settings.bank_name || '',
      directUpiConfigured: isValidUpiId(settings.merchant_upi_id),
      bankTransferConfigured: Boolean(
        settings.bank_account_number.trim() && isValidIfsc(settings.bank_ifsc)
      ),
    });
  });

  app.get('/api/student/payment-orders', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT po.id, po.order_ref, po.payment_type, po.course_id, c.slug AS course_slug, c.name AS course_name,
                po.original_amount, po.discount_amount, po.payable_amount,
                po.payment_method, po.provider, po.razorpay_order_id, po.razorpay_payment_id,
                po.utr_reference, po.status, po.verification_note, po.created_at, po.verified_at
         FROM payment_orders po
         LEFT JOIN courses c ON c.id = po.course_id
         WHERE po.user_id = ?
         ORDER BY po.created_at DESC, po.id DESC
         LIMIT 50`
      )
      .all(req.auth!.userId) as Array<{
      id: number;
      order_ref: string;
      payment_type: string;
      course_id: number | null;
      course_slug: string | null;
      course_name: string | null;
      original_amount: number;
      discount_amount: number;
      payable_amount: number;
      payment_method: string;
      provider: string;
      razorpay_order_id: string | null;
      razorpay_payment_id: string | null;
      utr_reference: string | null;
      status: string;
      verification_note: string;
      created_at: string;
      verified_at: string | null;
    }>;

    res.json({
      orders: rows.map((r) => ({
        id: r.id,
        orderRef: r.order_ref,
        paymentType: r.payment_type,
        courseId: r.course_id,
        courseSlug: r.course_slug,
        courseName: r.course_name,
        originalAmount: r.original_amount,
        discountAmount: r.discount_amount,
        payableAmount: r.payable_amount,
        paymentMethod: r.payment_method,
        provider: r.provider,
        razorpayOrderId: r.razorpay_order_id,
        razorpayPaymentId: r.razorpay_payment_id,
        utrReference: r.utr_reference,
        status: r.status,
        verificationNote: r.verification_note,
        createdAt: r.created_at,
        verifiedAt: r.verified_at,
      })),
    });
  });

  app.post('/api/payments/orders', requireStudent, async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.userId;
    const paymentType = req.body?.paymentType;
    const rawMethod =
      typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod.trim().toLowerCase() : '';
    const paymentMethod =
      rawMethod === 'qr' || rawMethod === 'upi' || rawMethod === 'netbanking' || rawMethod === 'card'
        ? rawMethod
        : null;

    if ((paymentType !== 'course_enrollment' && paymentType !== 'membership') || !paymentMethod) {
      res.status(400).json({ error: MSG.INVALID_INPUT });
      return;
    }

    let originalAmount = 500;
    let discountAmount = 0;
    let payableAmount = 500;
    let courseId: number | null = null;
    let itemTitle = 'Computer Lab Membership (1 Year)';

    if (paymentType === 'course_enrollment') {
      const cid = Number(req.body?.courseId);
      if (!Number.isInteger(cid) || cid <= 0) {
        res.status(400).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }
      const course = db
        .prepare('SELECT id, name, fee FROM courses WHERE id = ?')
        .get(cid) as { id: number; name: string; fee: number } | undefined;
      if (!course) {
        res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }
      const alreadyEnrolled = db
        .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(userId, cid) as { id: number } | undefined;
      if (alreadyEnrolled) {
        res.status(409).json({ error: MSG.ALREADY_ENROLLED });
        return;
      }
      const activeMembership = db
        .prepare(
          `SELECT id FROM memberships
           WHERE user_id = ? AND status = 'active' AND datetime(expires_at) > datetime('now')`
        )
        .get(userId) as { id: number } | undefined;

      courseId = course.id;
      itemTitle = course.name;
      originalAmount = course.fee;
      discountAmount = activeMembership ? Math.round(course.fee * 0.1) : 0;
      payableAmount = originalAmount - discountAmount;
    } else {
      const existingMem = db
        .prepare('SELECT id, status FROM memberships WHERE user_id = ?')
        .get(userId) as { id: number; status: string } | undefined;
      if (existingMem && existingMem.status === 'active') {
        res.status(409).json({ error: MSG.MEMBERSHIP_ALREADY_ACTIVE });
        return;
      }
    }

    const rzp = getRazorpayConfig();
    const orderRef = `SSR${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    if (rzp) {
      try {
        const authBasic = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64');
        const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authBasic}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: payableAmount * 100,
            currency: 'INR',
            receipt: orderRef,
            payment_capture: 1,
            notes: {
              userId: String(userId),
              paymentType,
              courseId: courseId ? String(courseId) : '',
              preferredMethod: paymentMethod,
            },
          }),
        });

        if (!rzpResp.ok) {
          res.status(502).json({ error: MSG.SERVER_ERROR });
          return;
        }
        const rzpOrder = (await rzpResp.json()) as { id: string; amount: number; currency: string };

        db.prepare(
          `INSERT INTO payment_orders
             (order_ref, user_id, payment_type, course_id, original_amount, discount_amount, payable_amount,
              payment_method, provider, razorpay_order_id, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'razorpay_live', ?, 'created')`
        ).run(
          orderRef,
          userId,
          paymentType,
          courseId,
          originalAmount,
          discountAmount,
          payableAmount,
          paymentMethod,
          rzpOrder.id
        );

        res.status(201).json({
          mode: 'razorpay_live',
          orderRef,
          razorpayOrderId: rzpOrder.id,
          razorpayKeyId: rzp.keyId,
          amountPaise: rzpOrder.amount,
          currency: rzpOrder.currency || 'INR',
          originalAmount,
          discountAmount,
          payableAmount,
          itemTitle,
          paymentMethod,
        });
      } catch {
        res.status(502).json({ error: MSG.SERVER_ERROR });
      }
      return;
    }

    // Without live Razorpay credentials:
    // - Card payments cannot be tokenized or transferred securely -> require live Razorpay keys
    if (paymentMethod === 'card') {
      res.status(400).json({ error: MSG.CARD_REQUIRES_LIVE_GATEWAY });
      return;
    }

    const settings = getPaymentSettings(db);

    if (paymentMethod === 'qr' || paymentMethod === 'upi') {
      if (!isValidUpiId(settings.merchant_upi_id)) {
        res.status(400).json({ error: MSG.PAYMENT_MERCHANT_NOT_CONFIGURED });
        return;
      }

      const payeeName = (settings.merchant_name.trim() || 'SSR Technologies')
        .replace(/[^a-zA-Z0-9 .\-]/g, '')
        .slice(0, 40);
      const txnNote = `SSR ${orderRef} ${itemTitle}`
        .replace(/[^a-zA-Z0-9 .\-]/g, '')
        .slice(0, 50);
      const upiIntentUrl =
        `upi://pay?pa=${encodeURIComponent(settings.merchant_upi_id.trim())}` +
        `&pn=${encodeURIComponent(payeeName || 'SSR Technologies')}` +
        `&tn=${encodeURIComponent(txnNote)}` +
        `&am=${encodeURIComponent(payableAmount.toFixed(2))}` +
        `&cu=INR`;
      const qrDataUrl = await QRCode.toDataURL(upiIntentUrl, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });

      db.prepare(
        `INSERT INTO payment_orders
           (order_ref, user_id, payment_type, course_id, original_amount, discount_amount, payable_amount,
            payment_method, provider, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'direct_upi', 'created')`
      ).run(
        orderRef,
        userId,
        paymentType,
        courseId,
        originalAmount,
        discountAmount,
        payableAmount,
        paymentMethod
      );

      res.status(201).json({
        mode: 'direct_upi',
        orderRef,
        upiIntentUrl,
        qrDataUrl,
        merchantUpiId: settings.merchant_upi_id.trim(),
        merchantName: settings.merchant_name.trim() || 'SSR Technologies',
        originalAmount,
        discountAmount,
        payableAmount,
        itemTitle,
        paymentMethod,
      });
      return;
    }

    // NetBanking / IMPS / NEFT bank-to-bank transfer
    if (!settings.bank_account_number.trim() || !isValidIfsc(settings.bank_ifsc)) {
      res.status(400).json({ error: MSG.PAYMENT_MERCHANT_NOT_CONFIGURED });
      return;
    }

    db.prepare(
      `INSERT INTO payment_orders
         (order_ref, user_id, payment_type, course_id, original_amount, discount_amount, payable_amount,
          payment_method, provider, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'netbanking', 'bank_transfer', 'created')`
    ).run(orderRef, userId, paymentType, courseId, originalAmount, discountAmount, payableAmount);

    res.status(201).json({
      mode: 'bank_transfer',
      orderRef,
      bankDetails: {
        accountName: settings.bank_account_name.trim() || 'SSR Technologies',
        accountNumber: settings.bank_account_number.trim(),
        ifsc: settings.bank_ifsc.trim().toUpperCase(),
        bankName: settings.bank_name.trim(),
      },
      originalAmount,
      discountAmount,
      payableAmount,
      itemTitle,
      paymentMethod: 'netbanking',
    });
  });

  app.post('/api/payments/razorpay/verify', requireStudent, async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rzp = getRazorpayConfig();
    if (!rzp) {
      res.status(400).json({ error: MSG.CARD_REQUIRES_LIVE_GATEWAY });
      return;
    }

    const orderRef = typeof req.body?.orderRef === 'string' ? req.body.orderRef.trim() : '';
    const rzpOrderId =
      typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
    const rzpPaymentId =
      typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
    const rzpSignature =
      typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';

    if (!orderRef || !rzpOrderId || !rzpPaymentId || !rzpSignature) {
      res.status(400).json({ error: MSG.PAYMENT_SIGNATURE_INVALID });
      return;
    }

    const order = db
      .prepare(
        `SELECT id, order_ref, user_id, payment_type, course_id, original_amount, discount_amount,
                payable_amount, payment_method, provider, razorpay_order_id, razorpay_payment_id, utr_reference, status
         FROM payment_orders
         WHERE order_ref = ? AND user_id = ? AND provider = 'razorpay_live'`
      )
      .get(orderRef, req.auth!.userId) as unknown as PaymentOrderRow | undefined;

    if (!order || order.razorpay_order_id !== rzpOrderId) {
      res.status(404).json({ error: MSG.ORDER_NOT_FOUND });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');

    if (!safeTimingEqual(expectedSig, rzpSignature)) {
      res.status(400).json({ error: MSG.PAYMENT_SIGNATURE_INVALID });
      return;
    }

    // Verify directly with Razorpay Payments API that real funds were captured/authorized for exact amount
    try {
      const authBasic = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64');
      const rzpPayResp = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(rzpPaymentId)}`,
        {
          headers: { Authorization: `Basic ${authBasic}` },
        }
      );
      if (!rzpPayResp.ok) {
        res.status(400).json({ error: MSG.PAYMENT_NOT_CAPTURED });
        return;
      }
      const payInfo = (await rzpPayResp.json()) as {
        id: string;
        order_id: string;
        amount: number;
        status: string;
      };
      if (
        payInfo.order_id !== rzpOrderId ||
        payInfo.amount !== order.payable_amount * 100 ||
        (payInfo.status !== 'captured' && payInfo.status !== 'authorized')
      ) {
        res.status(400).json({ error: MSG.PAYMENT_NOT_CAPTURED });
        return;
      }

      let finalStatus = payInfo.status;
      if (payInfo.status === 'authorized') {
        const capResp = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(rzpPaymentId)}/capture`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authBasic}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: order.payable_amount * 100,
              currency: 'INR',
            }),
          }
        );
        if (!capResp.ok) {
          res.status(400).json({ error: MSG.PAYMENT_NOT_CAPTURED });
          return;
        }
        const capData = (await capResp.json()) as { status?: string };
        if (capData.status !== 'captured') {
          res.status(400).json({ error: MSG.PAYMENT_NOT_CAPTURED });
          return;
        }
        finalStatus = 'captured';
      }

      const result = fulfillVerifiedOrder(db, order, {
        gatewayName: 'razorpay_live',
        gatewayPaymentId: rzpPaymentId,
        verificationNote: `Verified Razorpay ${finalStatus} (${rzpPaymentId})`,
      });

      res.json({
        ok: true,
        paymentId: rzpPaymentId,
        ...result,
      });
    } catch {
      res.status(502).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.post('/api/payments/razorpay/webhook', (req: AuthenticatedRequest, res) => {
    const rzp = getRazorpayConfig();
    const sig = String(req.headers['x-razorpay-signature'] || '');
    if (!rzp || !rzp.webhookSecret || !req.rawBody || !sig) {
      res.status(400).json({ error: MSG.PAYMENT_SIGNATURE_INVALID });
      return;
    }

    const expected = crypto
      .createHmac('sha256', rzp.webhookSecret)
      .update(req.rawBody)
      .digest('hex');

    if (!safeTimingEqual(expected, sig)) {
      res.status(400).json({ error: MSG.PAYMENT_SIGNATURE_INVALID });
      return;
    }

    const event = req.body?.event;
    const payEntity = req.body?.payload?.payment?.entity;
    if (
      (event === 'payment.captured' || event === 'order.paid') &&
      payEntity?.order_id &&
      payEntity?.id
    ) {
      const db = getDb();
      const order = db
        .prepare(
          `SELECT id, order_ref, user_id, payment_type, course_id, original_amount, discount_amount,
                  payable_amount, payment_method, provider, razorpay_order_id, razorpay_payment_id, utr_reference, status
           FROM payment_orders WHERE razorpay_order_id = ?`
        )
        .get(String(payEntity.order_id)) as unknown as PaymentOrderRow | undefined;

      if (order && Number(payEntity.amount) === order.payable_amount * 100) {
        fulfillVerifiedOrder(db, order, {
          gatewayName: 'razorpay_live',
          gatewayPaymentId: String(payEntity.id),
          verificationNote: `Webhook confirmed (${event})`,
        });
      }
    }

    res.json({ ok: true });
  });

  app.post('/api/payments/submit-utr', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const orderRef = typeof req.body?.orderRef === 'string' ? req.body.orderRef.trim() : '';
    const utrReference =
      typeof req.body?.utrReference === 'string' ? req.body.utrReference.trim().toUpperCase() : '';
    const payerNote = typeof req.body?.payerNote === 'string' ? req.body.payerNote.trim().slice(0, 120) : '';

    if (!orderRef) {
      res.status(404).json({ error: MSG.ORDER_NOT_FOUND });
      return;
    }
    if (!isValidUtr(utrReference)) {
      res.status(400).json({ error: MSG.UTR_INVALID });
      return;
    }

    const order = db
      .prepare(
        `SELECT id, status, provider FROM payment_orders
         WHERE order_ref = ? AND user_id = ?`
      )
      .get(orderRef, req.auth!.userId) as
      | { id: number; status: string; provider: string }
      | undefined;

    if (!order) {
      res.status(404).json({ error: MSG.ORDER_NOT_FOUND });
      return;
    }
    if (order.status === 'paid') {
      res.json({ status: 'paid', orderRef, utrReference });
      return;
    }

    const duplicateUtr = db
      .prepare(
        `SELECT id FROM payment_orders
         WHERE UPPER(utr_reference) = ? AND id != ? AND status IN ('pending_verification', 'paid')`
      )
      .get(utrReference, order.id) as { id: number } | undefined;

    if (duplicateUtr) {
      res.status(409).json({ error: MSG.UTR_DUPLICATE });
      return;
    }

    db.prepare(
      `UPDATE payment_orders
       SET utr_reference = ?, payer_note = ?, status = 'pending_verification', verification_note = ''
       WHERE id = ? AND user_id = ?`
    ).run(utrReference, payerNote, order.id, req.auth!.userId);

    res.status(202).json({
      status: 'pending_verification',
      orderRef,
      utrReference,
      message: bi(
        'UTR submitted! Your course/membership will unlock as soon as the institute verifies this bank/UPI credit.',
        'UTR సమర్పించబడింది! ఇన్‌స్టిట్యూట్ బ్యాంక్/UPI క్రెడిట్ నిర్ధారించిన వెంటనే కోర్సు ఓపెన్ అవుతుంది.'
      ),
    });
  });

  // Disable unverified instant-paid shortcuts so clicking Pay never unlocks without real verification
  app.post('/api/student/membership/purchase', requireStudent, (_req, res) => {
    res.status(402).json({ error: MSG.DIRECT_ENROLL_DISABLED });
  });

  app.post('/api/student/enroll', requireStudent, (_req, res) => {
    res.status(402).json({ error: MSG.DIRECT_ENROLL_DISABLED });
  });

  app.patch('/api/student/enrollments/:id/progress', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const enrollmentId = Number(req.params.id);
    const userId = req.auth!.userId;

    const enrollment = db
      .prepare(
        `SELECT e.id, e.user_id, c.syllabus_json
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         WHERE e.id = ? AND e.user_id = ?`
      )
      .get(enrollmentId, userId) as
      | { id: number; user_id: number; syllabus_json: string }
      | undefined;

    if (!enrollment) {
      res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
      return;
    }

    const syllabus = parseSyllabus(enrollment.syllabus_json);
    const rawModules: unknown[] = Array.isArray(req.body?.completedModules)
      ? req.body.completedModules
      : [];
    const validIndices: number[] = Array.from(
      new Set(
        rawModules
          .map((item) => Number(item))
          .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < syllabus.length)
      )
    ).sort((a, b) => a - b);

    const progressPct =
      syllabus.length > 0 ? Math.round((validIndices.length / syllabus.length) * 100) : 0;

    db.prepare(
      `UPDATE enrollments
       SET completed_modules_json = ?, progress_pct = ?
       WHERE id = ? AND user_id = ?`
    ).run(JSON.stringify(validIndices), progressPct, enrollmentId, userId);

    res.json({
      enrollmentId,
      completedModules: validIndices,
      progressPct,
    });
  });

  // ==========================================
  // SINGLE-ATTEMPT MODULE TEST ROUTES (STUDENT)
  // ==========================================
  app.get(
    '/api/student/courses/:slug/modules/:moduleIndex/test',
    requireStudent,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const userId = req.auth!.userId;
      const slug = String(req.params.slug || '').trim();
      const moduleIndex = Number(req.params.moduleIndex);

      if (!Number.isInteger(moduleIndex) || moduleIndex < 0) {
        res.status(400).json({ error: MSG.MODULE_NOT_FOUND });
        return;
      }

      const course = db
        .prepare('SELECT id, slug, name, syllabus_json FROM courses WHERE slug = ?')
        .get(slug) as
        | { id: number; slug: string; name: string; syllabus_json: string }
        | undefined;
      if (!course) {
        res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }

      const enrollment = db
        .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(userId, course.id) as { id: number } | undefined;
      if (!enrollment) {
        res.status(403).json({ error: MSG.NOT_ENROLLED });
        return;
      }

      const syllabus = parseSyllabus(course.syllabus_json);
      const moduleMeta = syllabus[moduleIndex];
      if (!moduleMeta) {
        res.status(404).json({ error: MSG.MODULE_NOT_FOUND });
        return;
      }

      const level = moduleMeta.level || MODULE_LEVELS[moduleIndex] || 'Intermediate';
      const quizQuestions = getModuleQuiz(course.slug, moduleIndex);

      const existing = db
        .prepare(
          `SELECT score, total_questions, percentage, passed, answers_json, submitted_at
           FROM module_test_attempts
           WHERE user_id = ? AND course_id = ? AND module_index = ?`
        )
        .get(userId, course.id, moduleIndex) as
        | {
            score: number;
            total_questions: number;
            percentage: number;
            passed: number;
            answers_json: string;
            submitted_at: string;
          }
        | undefined;

      if (existing) {
        const answers = parseAnswersArray(existing.answers_json);
        res.json({
          courseSlug: course.slug,
          courseName: course.name,
          moduleIndex,
          moduleTitle: moduleMeta.title,
          level,
          passPct: 60,
          alreadyAttempted: true,
          attempt: {
            moduleIndex,
            score: existing.score,
            totalQuestions: existing.total_questions,
            percentage: existing.percentage,
            passed: Boolean(existing.passed),
            submittedAt: existing.submitted_at,
            review: buildQuizReview(quizQuestions, answers),
          },
          questions: [],
        });
        return;
      }

      // Never leak correctIndex or explanation before submission
      res.json({
        courseSlug: course.slug,
        courseName: course.name,
        moduleIndex,
        moduleTitle: moduleMeta.title,
        level,
        passPct: 60,
        alreadyAttempted: false,
        attempt: null,
        questions: quizQuestions.map((q, idx) => ({
          index: idx,
          question: q.question,
          options: q.options,
        })),
      });
    }
  );

  app.post(
    '/api/student/courses/:slug/modules/:moduleIndex/test',
    requireStudent,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const userId = req.auth!.userId;
      const slug = String(req.params.slug || '').trim();
      const moduleIndex = Number(req.params.moduleIndex);

      if (!Number.isInteger(moduleIndex) || moduleIndex < 0) {
        res.status(400).json({ error: MSG.MODULE_NOT_FOUND });
        return;
      }

      const course = db
        .prepare('SELECT id, slug, name, syllabus_json FROM courses WHERE slug = ?')
        .get(slug) as
        | { id: number; slug: string; name: string; syllabus_json: string }
        | undefined;
      if (!course) {
        res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }

      const enrollment = db
        .prepare(
          'SELECT id, completed_modules_json FROM enrollments WHERE user_id = ? AND course_id = ?'
        )
        .get(userId, course.id) as { id: number; completed_modules_json: string } | undefined;
      if (!enrollment) {
        res.status(403).json({ error: MSG.NOT_ENROLLED });
        return;
      }

      const syllabus = parseSyllabus(course.syllabus_json);
      const moduleMeta = syllabus[moduleIndex];
      if (!moduleMeta) {
        res.status(404).json({ error: MSG.MODULE_NOT_FOUND });
        return;
      }

      const quizQuestions = getModuleQuiz(course.slug, moduleIndex);
      const rawAnswers: unknown[] = Array.isArray(req.body?.answers) ? req.body.answers : [];
      if (rawAnswers.length !== quizQuestions.length) {
        res.status(400).json({ error: MSG.TEST_ANSWERS_INVALID });
        return;
      }

      const answers: number[] = [];
      for (const a of rawAnswers) {
        const num = Number(a);
        if (!Number.isInteger(num) || num < 0 || num > 3) {
          res.status(400).json({ error: MSG.TEST_ANSWERS_INVALID });
          return;
        }
        answers.push(num);
      }

      let score = 0;
      quizQuestions.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) score += 1;
      });
      const totalQuestions = quizQuestions.length;
      const percentage = Math.round((score / totalQuestions) * 100);
      const passed = percentage >= 60 ? 1 : 0;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO module_test_attempts
             (user_id, course_id, module_index, score, total_questions, percentage, passed, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          userId,
          course.id,
          moduleIndex,
          score,
          totalQuestions,
          percentage,
          passed,
          JSON.stringify(answers)
        );

        const completedSet = new Set(parseCompletedModules(enrollment.completed_modules_json));
        completedSet.add(moduleIndex);
        const completedModules = Array.from(completedSet)
          .filter((i) => i >= 0 && i < syllabus.length)
          .sort((a, b) => a - b);
        const progressPct =
          syllabus.length > 0 ? Math.round((completedModules.length / syllabus.length) * 100) : 0;

        db.prepare(
          'UPDATE enrollments SET completed_modules_json = ?, progress_pct = ? WHERE id = ? AND user_id = ?'
        ).run(JSON.stringify(completedModules), progressPct, enrollment.id, userId);

        db.exec('COMMIT');

        const inserted = db
          .prepare(
            `SELECT submitted_at FROM module_test_attempts
             WHERE user_id = ? AND course_id = ? AND module_index = ?`
          )
          .get(userId, course.id, moduleIndex) as { submitted_at: string } | undefined;

        res.status(201).json({
          attempt: {
            moduleIndex,
            score,
            totalQuestions,
            percentage,
            passed: Boolean(passed),
            submittedAt: inserted?.submitted_at || new Date().toISOString(),
            review: buildQuizReview(quizQuestions, answers),
          },
          completedModules,
          progressPct,
        });
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore
        }
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('UNIQUE') || msg.includes('constraint')) {
          res.status(409).json({ error: MSG.TEST_ALREADY_ATTEMPTED });
          return;
        }
        res.status(500).json({ error: MSG.SERVER_ERROR });
      }
    }
  );

  // ==========================================
  // FINAL COURSE ASSESSMENT & CERTIFICATE (SSR TECHNOLOGIES)
  // ==========================================
  app.get(
    '/api/student/courses/:slug/final-exam',
    requireStudent,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const userId = req.auth!.userId;
      const slug = String(req.params.slug || '').trim();

      const course = db
        .prepare('SELECT id, slug, name, duration, mode, syllabus_json FROM courses WHERE slug = ?')
        .get(slug) as
        | { id: number; slug: string; name: string; duration: string; mode: string; syllabus_json: string }
        | undefined;
      if (!course) {
        res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }

      const enrollment = db
        .prepare('SELECT id, completed_modules_json FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(userId, course.id) as { id: number; completed_modules_json: string } | undefined;
      if (!enrollment) {
        res.status(403).json({ error: MSG.NOT_ENROLLED });
        return;
      }

      const syllabus = parseSyllabus(course.syllabus_json);
      const completedModules = parseCompletedModules(enrollment.completed_modules_json);
      const completedCount = completedModules.filter((i) => i >= 0 && i < syllabus.length).length;
      const unlocked = syllabus.length > 0 && completedCount >= syllabus.length;

      const examItems = buildFinalCourseExam(course.slug, syllabus);

      const certRow = db
        .prepare(
          `SELECT certificate_code, course_id, student_id_code, student_name, course_name,
                  duration, mode, score, total_questions, percentage, grade, issued_at
           FROM course_certificates
           WHERE user_id = ? AND course_id = ?`
        )
        .get(userId, course.id) as unknown as CertificateDbRow | undefined;

      const latestAttemptRow = db
        .prepare(
          `SELECT score, total_questions, percentage, passed, answers_json, submitted_at
           FROM final_exam_attempts
           WHERE user_id = ? AND course_id = ?
           ORDER BY passed DESC, id DESC
           LIMIT 1`
        )
        .get(userId, course.id) as
        | {
            score: number;
            total_questions: number;
            percentage: number;
            passed: number;
            answers_json: string;
            submitted_at: string;
          }
        | undefined;

      const latestAttempt = latestAttemptRow
        ? {
            score: latestAttemptRow.score,
            totalQuestions: latestAttemptRow.total_questions,
            percentage: latestAttemptRow.percentage,
            passed: Boolean(latestAttemptRow.passed),
            grade: computeCertificateGrade(latestAttemptRow.percentage),
            submittedAt: latestAttemptRow.submitted_at,
            review: buildQuizReview(examItems, parseAnswersArray(latestAttemptRow.answers_json)),
          }
        : null;

      res.json({
        courseSlug: course.slug,
        courseName: course.name,
        duration: course.duration,
        mode: course.mode,
        totalModules: syllabus.length,
        completedCount,
        unlocked,
        passPct: 60,
        certificate: certRow ? mapCertificateRow(certRow, course.slug) : null,
        latestAttempt,
        // Never leak correctIndex or explanation before passing/certification
        questions:
          unlocked && !certRow
            ? examItems.map((q, idx) => ({
                index: idx,
                question: q.question,
                options: q.options,
                moduleNumber: q.moduleNumber,
                moduleLevel: q.moduleLevel,
              }))
            : [],
      });
    }
  );

  app.post(
    '/api/student/courses/:slug/final-exam',
    requireStudent,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const userId = req.auth!.userId;
      const slug = String(req.params.slug || '').trim();

      const course = db
        .prepare('SELECT id, slug, name, duration, mode, syllabus_json FROM courses WHERE slug = ?')
        .get(slug) as
        | { id: number; slug: string; name: string; duration: string; mode: string; syllabus_json: string }
        | undefined;
      if (!course) {
        res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
        return;
      }

      const enrollment = db
        .prepare('SELECT id, completed_modules_json FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(userId, course.id) as { id: number; completed_modules_json: string } | undefined;
      if (!enrollment) {
        res.status(403).json({ error: MSG.NOT_ENROLLED });
        return;
      }

      const syllabus = parseSyllabus(course.syllabus_json);
      const completedModules = parseCompletedModules(enrollment.completed_modules_json);
      const completedCount = completedModules.filter((i) => i >= 0 && i < syllabus.length).length;
      if (syllabus.length === 0 || completedCount < syllabus.length) {
        res.status(403).json({
          error: 'Complete all course modules (100%) before taking the Final Course Assessment.',
        });
        return;
      }

      const examItems = buildFinalCourseExam(course.slug, syllabus);
      const rawAnswers: unknown[] = Array.isArray(req.body?.answers) ? req.body.answers : [];
      if (rawAnswers.length !== examItems.length) {
        res.status(400).json({ error: MSG.TEST_ANSWERS_INVALID });
        return;
      }

      const answers: number[] = [];
      for (const a of rawAnswers) {
        const num = Number(a);
        if (!Number.isInteger(num) || num < 0 || num > 3) {
          res.status(400).json({ error: MSG.TEST_ANSWERS_INVALID });
          return;
        }
        answers.push(num);
      }

      let score = 0;
      examItems.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) score += 1;
      });
      const totalQuestions = examItems.length;
      const percentage = Math.round((score / totalQuestions) * 100);
      const passed = percentage >= 60;
      const grade = computeCertificateGrade(percentage);

      const userRow = db
        .prepare('SELECT name, student_id_code, student_type FROM users WHERE id = ?')
        .get(userId) as
        | { name: string; student_id_code: string | null; student_type: string }
        | undefined;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO final_exam_attempts
             (user_id, course_id, score, total_questions, percentage, passed, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          userId,
          course.id,
          score,
          totalQuestions,
          percentage,
          passed ? 1 : 0,
          JSON.stringify(answers)
        );

        let certRow = db
          .prepare(
            `SELECT certificate_code, course_id, student_id_code, student_name, course_name,
                    duration, mode, score, total_questions, percentage, grade, issued_at
             FROM course_certificates
             WHERE user_id = ? AND course_id = ?`
          )
          .get(userId, course.id) as unknown as CertificateDbRow | undefined;

        if (passed && !certRow) {
          let studentIdCode = (userRow?.student_id_code || '').trim();
          if (!studentIdCode) {
            studentIdCode = generateNextStudentIdCode(db);
            db.prepare('UPDATE users SET student_id_code = ? WHERE id = ?').run(
              studentIdCode,
              userId
            );
          }
          const certCode = generateNextCertificateCode(db);
          const displayMode =
            course.mode === 'Both'
              ? userRow?.student_type === 'in_person'
                ? 'In-person'
                : 'Online'
              : course.mode;

          db.prepare(
            `INSERT INTO course_certificates
               (certificate_code, user_id, course_id, student_id_code, student_name, course_name,
                duration, mode, score, total_questions, percentage, grade)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            certCode,
            userId,
            course.id,
            studentIdCode,
            userRow?.name || 'Student',
            course.name,
            course.duration,
            displayMode,
            score,
            totalQuestions,
            percentage,
            grade
          );

          certRow = db
            .prepare(
              `SELECT certificate_code, course_id, student_id_code, student_name, course_name,
                      duration, mode, score, total_questions, percentage, grade, issued_at
               FROM course_certificates
               WHERE user_id = ? AND course_id = ?`
            )
            .get(userId, course.id) as unknown as CertificateDbRow | undefined;
        }

        const insertedAttempt = db
          .prepare(
            `SELECT submitted_at FROM final_exam_attempts
             WHERE user_id = ? AND course_id = ?
             ORDER BY id DESC LIMIT 1`
          )
          .get(userId, course.id) as { submitted_at: string } | undefined;

        db.exec('COMMIT');

        res.status(201).json({
          passed,
          attempt: {
            score,
            totalQuestions,
            percentage,
            passed,
            grade,
            submittedAt: insertedAttempt?.submitted_at || new Date().toISOString(),
            review: buildQuizReview(examItems, answers),
          },
          certificate: certRow ? mapCertificateRow(certRow, course.slug) : null,
        });
      } catch {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore
        }
        res.status(500).json({ error: MSG.SERVER_ERROR });
      }
    }
  );

  // Public non-PII registry of issued course completion certificates (never exposes email/phone)
  app.get('/api/certificates', (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT cc.certificate_code, cc.course_id, cc.student_id_code, cc.student_name,
                cc.course_name, cc.duration, cc.mode, cc.score, cc.total_questions,
                cc.percentage, cc.grade, cc.issued_at,
                COALESCE(c.slug, '') AS course_slug
         FROM course_certificates cc
         LEFT JOIN courses c ON c.id = cc.course_id
         ORDER BY cc.issued_at DESC, cc.id DESC`
      )
      .all() as unknown as Array<CertificateDbRow & { course_slug: string }>;

    const certificates = rows.map((row) => mapCertificateRow(row, row.course_slug));
    const uniqueCourses = new Set(certificates.map((c) => c.courseId)).size;

    res.json({
      certificates,
      totalIssued: certificates.length,
      coursesCertifiedCount: uniqueCourses,
    });
  });

  // Authenticated student's own issued certificates
  app.get('/api/student/certificates', requireStudent, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.userId;
    const rows = db
      .prepare(
        `SELECT cc.certificate_code, cc.course_id, cc.student_id_code, cc.student_name,
                cc.course_name, cc.duration, cc.mode, cc.score, cc.total_questions,
                cc.percentage, cc.grade, cc.issued_at,
                COALESCE(c.slug, '') AS course_slug
         FROM course_certificates cc
         LEFT JOIN courses c ON c.id = cc.course_id
         WHERE cc.user_id = ?
         ORDER BY cc.issued_at DESC, cc.id DESC`
      )
      .all(userId) as unknown as Array<CertificateDbRow & { course_slug: string }>;

    res.json({
      certificates: rows.map((row) => mapCertificateRow(row, row.course_slug)),
    });
  });

  // ==========================================
  // ADMIN ROUTES (STRICT ROLE GUARD)
  // ==========================================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();

    const totalStudents = (
      db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'").get() as { cnt: number }
    ).cnt;

    const newJoinsThisMonth = (
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM users
           WHERE role = 'student' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')`
        )
        .get() as { cnt: number }
    ).cnt;

    const activeMemberCount = (
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM memberships
           WHERE status = 'active' AND datetime(expires_at) > datetime('now')`
        )
        .get() as { cnt: number }
    ).cnt;

    const membershipRevenue = (
      db
        .prepare(
          `SELECT COALESCE(SUM(amount), 0) AS total FROM payments
           WHERE payment_type = 'membership' AND status = 'paid'`
        )
        .get() as { total: number }
    ).total;

    const courseRevenue = (
      db
        .prepare(
          `SELECT COALESCE(SUM(amount), 0) AS total FROM payments
           WHERE payment_type = 'course_enrollment' AND status = 'paid'`
        )
        .get() as { total: number }
    ).total;

    const popularRow = db
      .prepare(
        `SELECT c.name, COUNT(e.id) AS enrollments
         FROM courses c
         LEFT JOIN enrollments e ON e.course_id = c.id
         GROUP BY c.id
         ORDER BY enrollments DESC, c.view_count DESC
         LIMIT 1`
      )
      .get() as { name: string; enrollments: number } | undefined;

    const liveSessionsCount = (
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM student_sessions
           WHERE is_active = 1 AND datetime(last_heartbeat_at) >= datetime('now', '-5 minutes')`
        )
        .get() as { cnt: number }
    ).cnt;

    const allCourseViews = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.fee, c.duration, c.mode, c.view_count,
                COUNT(e.id) AS enrollment_count,
                COALESCE(SUM(e.paid_fee), 0) AS total_revenue,
                COALESCE(ROUND(AVG(e.progress_pct)), 0) AS avg_progress,
                SUM(CASE WHEN u.student_type = 'online' THEN 1 ELSE 0 END) AS online_count,
                SUM(CASE WHEN u.student_type = 'in_person' THEN 1 ELSE 0 END) AS in_person_count
         FROM courses c
         LEFT JOIN enrollments e ON e.course_id = c.id
         LEFT JOIN users u ON u.id = e.user_id
         GROUP BY c.id
         ORDER BY enrollment_count DESC, c.view_count DESC, c.id ASC`
      )
      .all() as Array<{
      id: number;
      slug: string;
      name: string;
      fee: number;
      duration: string;
      mode: string;
      view_count: number;
      enrollment_count: number;
      total_revenue: number;
      avg_progress: number;
      online_count: number;
      in_person_count: number;
    }>;

    res.json({
      kpis: {
        totalStudents,
        newJoinsThisMonth,
        activeMemberCount,
        membershipRevenue,
        courseRevenue,
        mostPopularCourse: popularRow ? popularRow.name : 'N/A',
        mostPopularEnrollments: popularRow ? popularRow.enrollments : 0,
        liveSessionsCount,
      },
      allCourseViews: allCourseViews.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        fee: c.fee,
        duration: c.duration,
        mode: c.mode,
        viewCount: c.view_count,
        enrollmentCount: c.enrollment_count,
        totalRevenue: c.total_revenue,
        avgProgress: c.avg_progress,
        onlineCount: c.online_count || 0,
        inPersonCount: c.in_person_count || 0,
      })),
    });
  });

  app.get('/api/admin/students', requireAdmin, (req, res) => {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const courseId = typeof req.query.courseId === 'string' ? Number(req.query.courseId) : 0;
    const studentType = typeof req.query.studentType === 'string' ? req.query.studentType.trim() : '';
    const membershipStatus =
      typeof req.query.membershipStatus === 'string' ? req.query.membershipStatus.trim() : '';
    const joinMonth = typeof req.query.joinMonth === 'string' ? req.query.joinMonth.trim() : '';

    const conditions: string[] = ["u.role = 'student'"];
    const params: (string | number)[] = [];

    if (search) {
      conditions.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR u.phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (studentType === 'online' || studentType === 'in_person') {
      conditions.push('u.student_type = ?');
      params.push(studentType);
    }
    if (joinMonth && /^\d{4}-\d{2}$/.test(joinMonth)) {
      conditions.push("strftime('%Y-%m', u.created_at) = ?");
      params.push(joinMonth);
    }
    if (courseId > 0) {
      conditions.push('EXISTS (SELECT 1 FROM enrollments e2 WHERE e2.user_id = u.id AND e2.course_id = ?)');
      params.push(courseId);
    }
    if (membershipStatus === 'active') {
      conditions.push("m.status = 'active' AND datetime(m.expires_at) > datetime('now')");
    } else if (membershipStatus === 'none') {
      conditions.push('m.id IS NULL');
    } else if (membershipStatus === 'expired') {
      conditions.push("m.id IS NOT NULL AND (m.status != 'active' OR datetime(m.expires_at) <= datetime('now'))");
    }

    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.student_type, u.created_at, u.reset_requested_at,
                m.id AS membership_id, m.membership_code, m.status AS membership_status,
                m.remaining_hours, m.total_hours, m.expires_at
         FROM users u
         LEFT JOIN memberships m ON m.user_id = u.id
         WHERE ${conditions.join(' AND ')}
         ORDER BY CASE WHEN u.reset_requested_at IS NOT NULL THEN 0 ELSE 1 END, u.created_at DESC, u.id DESC`
      )
      .all(...params) as Array<{
      id: number;
      name: string;
      email: string | null;
      phone: string | null;
      student_type: 'online' | 'in_person';
      created_at: string;
      reset_requested_at: string | null;
      membership_id: number | null;
      membership_code: string | null;
      membership_status: string | null;
      remaining_hours: number | null;
      total_hours: number | null;
      expires_at: string | null;
    }>;

    const enrollmentsAll = db
      .prepare(
        `SELECT e.user_id, e.course_id, c.name AS course_name, c.syllabus_json,
                e.paid_fee, e.progress_pct, e.completed_modules_json
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id`
      )
      .all() as Array<{
      user_id: number;
      course_id: number;
      course_name: string;
      syllabus_json: string;
      paid_fee: number;
      progress_pct: number;
      completed_modules_json: string;
    }>;

    const attemptsAll = db
      .prepare('SELECT user_id, percentage FROM module_test_attempts')
      .all() as Array<{ user_id: number; percentage: number }>;

    const attemptsSummaryMap = new Map<number, { count: number; totalPct: number }>();
    for (const att of attemptsAll) {
      const cur = attemptsSummaryMap.get(att.user_id) || { count: 0, totalPct: 0 };
      cur.count += 1;
      cur.totalPct += att.percentage;
      attemptsSummaryMap.set(att.user_id, cur);
    }

    const enrollMap = new Map<
      number,
      Array<{ courseId: number; courseName: string; paidFee: number; progressPct: number }>
    >();
    const modulesSummaryMap = new Map<number, { completed: number; total: number }>();
    for (const enr of enrollmentsAll) {
      const list = enrollMap.get(enr.user_id) || [];
      list.push({
        courseId: enr.course_id,
        courseName: enr.course_name,
        paidFee: enr.paid_fee,
        progressPct: enr.progress_pct,
      });
      enrollMap.set(enr.user_id, list);

      const sylLen = parseSyllabus(enr.syllabus_json).length;
      const doneLen = parseCompletedModules(enr.completed_modules_json).length;
      const mCur = modulesSummaryMap.get(enr.user_id) || { completed: 0, total: 0 };
      mCur.completed += Math.min(doneLen, sylLen);
      mCur.total += sylLen;
      modulesSummaryMap.set(enr.user_id, mCur);
    }

    res.json({
      students: rows.map((r) => {
        const modStats = modulesSummaryMap.get(r.id) || { completed: 0, total: 0 };
        const attStats = attemptsSummaryMap.get(r.id) || { count: 0, totalPct: 0 };
        return {
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          studentType: r.student_type,
          createdAt: r.created_at,
          resetRequestedAt: r.reset_requested_at,
          enrollments: enrollMap.get(r.id) || [],
          completedModulesCount: modStats.completed,
          totalModulesCount: modStats.total,
          testsAttemptedCount: attStats.count,
          avgTestScorePct:
            attStats.count > 0 ? Math.round(attStats.totalPct / attStats.count) : null,
          membership: r.membership_id
            ? {
                id: r.membership_id,
                membershipCode: r.membership_code,
                status: r.membership_status,
                remainingHours: r.remaining_hours,
                totalHours: r.total_hours,
                expiresAt: r.expires_at,
              }
            : null,
        };
      }),
    });
  });

  app.get('/api/admin/students/:id/progress', requireAdmin, (req, res) => {
    const db = getDb();
    const studentId = Number(req.params.id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
      res.status(400).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }

    const student = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.student_type, u.created_at,
                m.membership_code, m.status AS membership_status, m.remaining_hours, m.total_hours
         FROM users u
         LEFT JOIN memberships m ON m.user_id = u.id
         WHERE u.id = ? AND u.role = 'student'`
      )
      .get(studentId) as
      | {
          id: number;
          name: string;
          email: string | null;
          phone: string | null;
          student_type: 'online' | 'in_person';
          created_at: string;
          membership_code: string | null;
          membership_status: string | null;
          remaining_hours: number | null;
          total_hours: number | null;
        }
      | undefined;

    if (!student) {
      res.status(404).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }

    const enrollments = db
      .prepare(
        `SELECT e.id AS enrollment_id, e.course_id, e.paid_fee, e.progress_pct,
                e.completed_modules_json, e.enrolled_at,
                c.slug, c.name AS course_name, c.duration, c.mode, c.syllabus_json
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         WHERE e.user_id = ?
         ORDER BY e.enrolled_at DESC`
      )
      .all(studentId) as Array<{
      enrollment_id: number;
      course_id: number;
      paid_fee: number;
      progress_pct: number;
      completed_modules_json: string;
      enrolled_at: string;
      slug: string;
      course_name: string;
      duration: string;
      mode: string;
      syllabus_json: string;
    }>;

    const attempts = db
      .prepare(
        `SELECT course_id, module_index, score, total_questions, percentage, passed, submitted_at
         FROM module_test_attempts
         WHERE user_id = ?`
      )
      .all(studentId) as Array<{
      course_id: number;
      module_index: number;
      score: number;
      total_questions: number;
      percentage: number;
      passed: number;
      submitted_at: string;
    }>;

    const attemptMap = new Map<string, typeof attempts[number]>();
    for (const a of attempts) {
      attemptMap.set(`${a.course_id}:${a.module_index}`, a);
    }

    let totalModules = 0;
    let completedModulesCount = 0;
    let testsAttemptedCount = 0;
    let passedTestsCount = 0;
    let totalScorePctSum = 0;

    const coursesDetail = enrollments.map((enr) => {
      const syllabus = parseSyllabus(enr.syllabus_json);
      const completedSet = new Set(parseCompletedModules(enr.completed_modules_json));

      let courseCompleted = 0;
      let courseTests = 0;
      let coursePctSum = 0;

      const modules = syllabus.map((m, idx) => {
        const done = completedSet.has(idx);
        if (done) courseCompleted += 1;
        const att = attemptMap.get(`${enr.course_id}:${idx}`);
        if (att) {
          courseTests += 1;
          coursePctSum += att.percentage;
          if (att.passed) passedTestsCount += 1;
        }
        return {
          moduleIndex: idx,
          title: m.title,
          level: m.level || MODULE_LEVELS[idx] || 'Intermediate',
          hours: m.hours,
          topicCount: Array.isArray(m.topics) ? m.topics.length : 0,
          completed: done,
          attempt: att
            ? {
                score: att.score,
                totalQuestions: att.total_questions,
                percentage: att.percentage,
                passed: Boolean(att.passed),
                submittedAt: att.submitted_at,
              }
            : null,
        };
      });

      totalModules += syllabus.length;
      completedModulesCount += courseCompleted;
      testsAttemptedCount += courseTests;
      totalScorePctSum += coursePctSum;

      return {
        enrollmentId: enr.enrollment_id,
        courseId: enr.course_id,
        courseSlug: enr.slug,
        courseName: enr.course_name,
        duration: enr.duration,
        mode: enr.mode,
        paidFee: enr.paid_fee,
        enrolledAt: enr.enrolled_at,
        progressPct: enr.progress_pct,
        totalModules: syllabus.length,
        completedModulesCount: courseCompleted,
        testsAttemptedCount: courseTests,
        avgScorePct: courseTests > 0 ? Math.round(coursePctSum / courseTests) : null,
        modules,
      };
    });

    res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        studentType: student.student_type,
        createdAt: student.created_at,
        membershipCode: student.membership_code,
        membershipStatus: student.membership_status,
        remainingHours: student.remaining_hours,
        totalHours: student.total_hours,
      },
      summary: {
        enrolledCoursesCount: coursesDetail.length,
        totalModules,
        completedModulesCount,
        testsAttemptedCount,
        passedTestsCount,
        avgScorePct:
          testsAttemptedCount > 0 ? Math.round(totalScorePctSum / testsAttemptedCount) : null,
      },
      courses: coursesDetail,
    });
  });

  app.post('/api/admin/students', requireAdmin, (req, res) => {
    const db = getDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phoneRaw = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const studentType =
      req.body?.studentType === 'in_person' || req.body?.studentType === 'online'
        ? req.body.studentType
        : 'in_person';
    const initialCourseId = req.body?.courseId ? Number(req.body.courseId) : 0;

    if (name.length < 2) {
      res.status(400).json({ error: MSG.NAME_REQUIRED });
      return;
    }
    if (emailRaw && !isValidEmail(emailRaw)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!isValidPhone(phoneRaw)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const emailValue = emailRaw || null;
    const duplicate = db
      .prepare('SELECT id FROM users WHERE (email IS NOT NULL AND LOWER(email) = LOWER(?)) OR phone = ?')
      .get(emailValue || '', phoneRaw) as { id: number } | undefined;
    if (duplicate) {
      res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
      return;
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const course =
        initialCourseId > 0
          ? (db
              .prepare('SELECT id, slug, fee FROM courses WHERE id = ?')
              .get(initialCourseId) as { id: number; slug: string; fee: number } | undefined)
          : undefined;

      const studentIdCode = generateNextStudentIdCode(db, course?.slug || 'ST');

      const adminStudentHash = hashPassword(password);
      const ins = db
        .prepare(
          `INSERT INTO users (name, email, phone, password_hash, role, student_type, student_id_code)
           VALUES (?, ?, ?, ?, 'student', ?, ?)`
        )
        .run(name, emailValue, phoneRaw, adminStudentHash, studentType, studentIdCode);
      const studentId = Number(ins.lastInsertRowid);

      if (course) {
        const enr = db
          .prepare(
            `INSERT INTO enrollments (user_id, course_id, original_fee, discount_amount, paid_fee, progress_pct, completed_modules_json)
             VALUES (?, ?, ?, 0, ?, 0, '[]')`
          )
          .run(studentId, course.id, course.fee, course.fee);
        db.prepare(
          `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status)
           VALUES (?, 'course_enrollment', ?, ?, 0, 'admin_manual', ?, 'paid')`
        ).run(studentId, Number(enr.lastInsertRowid), course.fee, `adm_enr_${Date.now()}`);
      }

      db.exec('COMMIT');

      if (isPostgresConfigured() && emailValue) {
        syncStudentAccountToPostgres({
          name,
          email: emailValue,
          phone: phoneRaw,
          passwordHash: adminStudentHash,
          role: 'student',
          studentType,
          studentIdCode,
        }).catch((err) => {
          console.error('PostgreSQL admin student sync warning:', err);
        });
      }

      res
        .status(201)
        .json({ id: studentId, name, email: emailValue, phone: phoneRaw, studentType, studentIdCode });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.patch('/api/admin/students/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db
      .prepare("SELECT id, name, email, phone, student_type FROM users WHERE id = ? AND role = 'student'")
      .get(id) as
      | { id: number; name: string; email: string | null; phone: string | null; student_type: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
    const emailRaw =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : existing.email || '';
    const phoneRaw =
      typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : existing.phone || '';
    const studentType =
      req.body?.studentType === 'online' || req.body?.studentType === 'in_person'
        ? req.body.studentType
        : existing.student_type;
    const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: MSG.NAME_REQUIRED });
      return;
    }
    if (emailRaw && !isValidEmail(emailRaw)) {
      res.status(400).json({ error: MSG.EMAIL_INVALID });
      return;
    }
    if (!isValidPhone(phoneRaw)) {
      res.status(400).json({ error: MSG.PHONE_INVALID });
      return;
    }
    if (newPassword && newPassword.length < 8) {
      res.status(400).json({ error: MSG.PASSWORD_WEAK });
      return;
    }

    const duplicate = db
      .prepare(
        'SELECT id FROM users WHERE id != ? AND ((email IS NOT NULL AND LOWER(email) = LOWER(?)) OR phone = ?)'
      )
      .get(id, emailRaw || '', phoneRaw) as { id: number } | undefined;
    if (duplicate) {
      res.status(409).json({ error: MSG.DUPLICATE_ACCOUNT });
      return;
    }

    if (newPassword) {
      db.prepare(
        'UPDATE users SET name = ?, email = ?, phone = ?, student_type = ?, password_hash = ?, reset_requested_at = NULL WHERE id = ?'
      ).run(name, emailRaw || null, phoneRaw, studentType, hashPassword(newPassword), id);
      db.prepare(
        "UPDATE student_sessions SET is_active = 0, logged_out_at = COALESCE(logged_out_at, datetime('now')) WHERE user_id = ? AND is_active = 1"
      ).run(id);
    } else {
      db.prepare('UPDATE users SET name = ?, email = ?, phone = ?, student_type = ? WHERE id = ?').run(
        name,
        emailRaw || null,
        phoneRaw,
        studentType,
        id
      );
    }

    res.json({ ok: true });
  });

  app.delete('/api/admin/students/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db
      .prepare("SELECT email, phone FROM users WHERE id = ? AND role = 'student'")
      .get(id) as { email: string | null; phone: string | null } | undefined;
    if (!existing) {
      res.status(404).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }
    const result = db.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }
    if (isPostgresConfigured()) {
      deletePostgresStudentByEmailOrPhone(existing.email, existing.phone).catch((err) => {
        console.error('PostgreSQL student delete sync warning:', err);
      });
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/sessions', requireAdmin, (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT s.id, s.user_id, s.token_id, s.user_agent, s.ip_address,
                s.login_at, s.last_heartbeat_at, s.logged_out_at, s.is_active,
                CASE WHEN s.is_active = 1 AND datetime(s.last_heartbeat_at) >= datetime('now', '-5 minutes') THEN 1 ELSE 0 END AS is_live_now,
                u.name AS student_name, u.email AS student_email, u.phone AS student_phone, u.student_type
         FROM student_sessions s
         JOIN users u ON u.id = s.user_id
         ORDER BY is_live_now DESC, s.is_active DESC, s.last_heartbeat_at DESC
         LIMIT 100`
      )
      .all() as Array<{
      id: number;
      user_id: number;
      token_id: string;
      user_agent: string;
      ip_address: string;
      login_at: string;
      last_heartbeat_at: string;
      logged_out_at: string | null;
      is_active: number;
      is_live_now: number;
      student_name: string;
      student_email: string | null;
      student_phone: string | null;
      student_type: string;
    }>;

    res.json({
      sessions: rows.map((s) => ({
        id: s.id,
        userId: s.user_id,
        studentName: s.student_name,
        studentEmail: s.student_email,
        studentPhone: s.student_phone,
        studentType: s.student_type,
        userAgent: s.user_agent,
        ipAddress: s.ip_address,
        loginAt: s.login_at,
        lastHeartbeatAt: s.last_heartbeat_at,
        loggedOutAt: s.logged_out_at,
        isActive: s.is_active === 1,
        isLiveNow: s.is_live_now === 1,
      })),
    });
  });

  app.post('/api/admin/sessions/:id/logout', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    db.prepare(
      `UPDATE student_sessions
       SET is_active = 0, logged_out_at = datetime('now')
       WHERE id = ?`
    ).run(id);
    res.json({ ok: true });
  });

  app.get('/api/admin/memberships', requireAdmin, (_req, res) => {
    const db = getDb();
    const memberships = db
      .prepare(
        `SELECT m.id, m.user_id, m.membership_code, m.status, m.total_hours, m.remaining_hours,
                m.issued_at, m.expires_at,
                u.name AS student_name, u.email AS student_email, u.phone AS student_phone, u.student_type
         FROM memberships m
         JOIN users u ON u.id = m.user_id
         ORDER BY m.id DESC`
      )
      .all() as Array<{
      id: number;
      user_id: number;
      membership_code: string;
      status: string;
      total_hours: number;
      remaining_hours: number;
      issued_at: string;
      expires_at: string;
      student_name: string;
      student_email: string | null;
      student_phone: string | null;
      student_type: string;
    }>;

    const logs = db
      .prepare(
        `SELECT l.id, l.membership_id, l.delta_hours, l.previous_hours, l.new_hours, l.reason, l.created_at,
                m.membership_code, stu.name AS student_name, adm.name AS changed_by_name
         FROM membership_hours_log l
         JOIN memberships m ON m.id = l.membership_id
         JOIN users stu ON stu.id = m.user_id
         LEFT JOIN users adm ON adm.id = l.changed_by_user_id
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT 100`
      )
      .all() as Array<{
      id: number;
      membership_id: number;
      delta_hours: number;
      previous_hours: number;
      new_hours: number;
      reason: string;
      created_at: string;
      membership_code: string;
      student_name: string;
      changed_by_name: string | null;
    }>;

    res.json({
      memberships: memberships.map((m) => ({
        id: m.id,
        userId: m.user_id,
        membershipCode: m.membership_code,
        status: m.status,
        totalHours: m.total_hours,
        remainingHours: m.remaining_hours,
        issuedAt: m.issued_at,
        expiresAt: m.expires_at,
        studentName: m.student_name,
        studentEmail: m.student_email,
        studentPhone: m.student_phone,
        studentType: m.student_type,
      })),
      hoursLog: logs.map((l) => ({
        id: l.id,
        membershipId: l.membership_id,
        membershipCode: l.membership_code,
        studentName: l.student_name,
        deltaHours: l.delta_hours,
        previousHours: l.previous_hours,
        newHours: l.new_hours,
        reason: l.reason,
        changedByName: l.changed_by_name || 'System',
        createdAt: l.created_at,
      })),
    });
  });

  app.post('/api/admin/memberships', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = Number(req.body?.userId);
    const totalHours = req.body?.totalHours !== undefined ? Number(req.body.totalHours) : 30;
    const recordPayment = req.body?.recordPayment !== false;

    const student = db
      .prepare("SELECT id FROM users WHERE id = ? AND role = 'student'")
      .get(userId) as { id: number } | undefined;
    if (!student) {
      res.status(404).json({ error: MSG.STUDENT_NOT_FOUND });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM memberships WHERE user_id = ?')
      .get(userId) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: MSG.MEMBERSHIP_ALREADY_ACTIVE });
      return;
    }

    if (!Number.isFinite(totalHours) || totalHours < 0) {
      res.status(400).json({ error: MSG.HOURS_NEGATIVE });
      return;
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const code = generateNextMembershipCode(db);
      const ins = db
        .prepare(
          `INSERT INTO memberships (user_id, membership_code, status, total_hours, remaining_hours, issued_at, expires_at)
           VALUES (?, ?, 'active', ?, ?, datetime('now'), datetime('now', '+1 year'))`
        )
        .run(userId, code, totalHours, totalHours);
      const membershipId = Number(ins.lastInsertRowid);

      db.prepare(
        `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason)
         VALUES (?, ?, ?, 0, ?, 'Computer Lab Membership issued by Admin')`
      ).run(membershipId, req.auth!.userId, totalHours, totalHours);

      if (recordPayment) {
        db.prepare(
          `INSERT INTO payments (user_id, payment_type, reference_id, amount, discount_applied, gateway, gateway_payment_id, status)
           VALUES (?, 'membership', ?, 500, 0, 'admin_manual', ?, 'paid')`
        ).run(userId, membershipId, `adm_mem_${Date.now()}`);
      }

      db.exec('COMMIT');
      res.status(201).json({ id: membershipId, membershipCode: code });
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.patch('/api/admin/memberships/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const membership = db
      .prepare('SELECT id, status, total_hours, remaining_hours, expires_at FROM memberships WHERE id = ?')
      .get(id) as
      | {
          id: number;
          status: 'active' | 'expired' | 'cancelled';
          total_hours: number;
          remaining_hours: number;
          expires_at: string;
        }
      | undefined;

    if (!membership) {
      res.status(404).json({ error: MSG.MEMBERSHIP_NOT_FOUND });
      return;
    }

    const nextStatus =
      req.body?.status === 'active' ||
      req.body?.status === 'expired' ||
      req.body?.status === 'cancelled'
        ? req.body.status
        : membership.status;
    const nextExpiresAt =
      typeof req.body?.expiresAt === 'string' && req.body.expiresAt.trim()
        ? req.body.expiresAt.trim()
        : membership.expires_at;

    const hasDelta = req.body?.deltaHours !== undefined && req.body?.deltaHours !== null && req.body?.deltaHours !== '';
    const deltaHours = hasDelta ? Number(req.body.deltaHours) : 0;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

    if (hasDelta) {
      if (!Number.isFinite(deltaHours) || deltaHours === 0 || reason.length < 3) {
        res.status(400).json({ error: MSG.HOURS_INVALID });
        return;
      }
      const newHours = Math.round((membership.remaining_hours + deltaHours) * 100) / 100;
      if (newHours < 0) {
        res.status(400).json({ error: MSG.HOURS_NEGATIVE });
        return;
      }
      const nextTotalHours = Math.max(membership.total_hours, newHours);

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `UPDATE memberships
           SET status = ?, expires_at = ?, remaining_hours = ?, total_hours = ?
           WHERE id = ?`
        ).run(nextStatus, nextExpiresAt, newHours, nextTotalHours, id);

        db.prepare(
          `INSERT INTO membership_hours_log (membership_id, changed_by_user_id, delta_hours, previous_hours, new_hours, reason)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(id, req.auth!.userId, deltaHours, membership.remaining_hours, newHours, reason);

        db.exec('COMMIT');
        res.json({ ok: true, remainingHours: newHours });
      } catch {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore
        }
        res.status(500).json({ error: MSG.SERVER_ERROR });
      }
      return;
    }

    db.prepare('UPDATE memberships SET status = ?, expires_at = ? WHERE id = ?').run(
      nextStatus,
      nextExpiresAt,
      id
    );
    res.json({ ok: true, remainingHours: membership.remaining_hours });
  });

  app.delete('/api/admin/memberships/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM memberships WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: MSG.MEMBERSHIP_NOT_FOUND });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/courses', requireAdmin, (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.description, c.fee, c.duration, c.mode, c.syllabus_json, c.view_count,
                COUNT(e.id) AS enrollment_count
         FROM courses c
         LEFT JOIN enrollments e ON e.course_id = c.id
         GROUP BY c.id
         ORDER BY c.id ASC`
      )
      .all() as Array<{
      id: number;
      slug: string;
      name: string;
      description: string;
      fee: number;
      duration: string;
      mode: string;
      syllabus_json: string;
      view_count: number;
      enrollment_count: number;
    }>;

    res.json({
      courses: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        fee: r.fee,
        duration: r.duration,
        mode: r.mode,
        syllabus: parseSyllabus(r.syllabus_json),
        viewCount: r.view_count,
        enrollmentCount: r.enrollment_count,
      })),
    });
  });

  app.post('/api/admin/courses', requireAdmin, (req, res) => {
    const db = getDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const fee = Number(req.body?.fee);
    const duration = typeof req.body?.duration === 'string' ? req.body.duration.trim() : '';
    const mode = req.body?.mode;
    const syllabus: SyllabusModule[] = Array.isArray(req.body?.syllabus) ? req.body.syllabus : [];

    if (
      name.length < 2 ||
      description.length < 10 ||
      !Number.isFinite(fee) ||
      fee < 0 ||
      !duration ||
      (mode !== 'In-person' && mode !== 'Online' && mode !== 'Both')
    ) {
      res.status(400).json({ error: MSG.INVALID_INPUT });
      return;
    }

    let slug = slugify(name);
    const slugExists = db.prepare('SELECT id FROM courses WHERE slug = ?').get(slug) as
      | { id: number }
      | undefined;
    if (slugExists) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const ins = db
      .prepare(
        `INSERT INTO courses (slug, name, description, fee, duration, mode, syllabus_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(slug, name, description, Math.round(fee), duration, mode, JSON.stringify(syllabus));

    res.status(201).json({ id: Number(ins.lastInsertRowid), slug });
  });

  app.patch('/api/admin/courses/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(id) as
      | {
          id: number;
          name: string;
          description: string;
          fee: number;
          duration: string;
          mode: string;
          syllabus_json: string;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : existing.description;
    const fee = req.body?.fee !== undefined ? Number(req.body.fee) : existing.fee;
    const duration =
      typeof req.body?.duration === 'string' ? req.body.duration.trim() : existing.duration;
    const mode =
      req.body?.mode === 'In-person' || req.body?.mode === 'Online' || req.body?.mode === 'Both'
        ? req.body.mode
        : existing.mode;
    const syllabus = Array.isArray(req.body?.syllabus)
      ? JSON.stringify(req.body.syllabus)
      : existing.syllabus_json;

    if (name.length < 2 || description.length < 10 || !Number.isFinite(fee) || fee < 0 || !duration) {
      res.status(400).json({ error: MSG.INVALID_INPUT });
      return;
    }

    db.prepare(
      `UPDATE courses
       SET name = ?, description = ?, fee = ?, duration = ?, mode = ?, syllabus_json = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(name, description, Math.round(fee), duration, mode, syllabus, id);

    res.json({ ok: true });
  });

  app.delete('/api/admin/courses/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM courses WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: MSG.COURSE_NOT_FOUND });
      return;
    }
    res.json({ ok: true });
  });

  // ==========================================
  // ADMIN PAYMENT SETTINGS & UTR VERIFICATION
  // ==========================================
  app.get('/api/admin/payment-settings', requireAdmin, (_req, res) => {
    const db = getDb();
    const settings = getPaymentSettings(db);
    const rzp = getRazorpayConfig();
    res.json({
      settings: {
        merchantName: settings.merchant_name,
        merchantUpiId: settings.merchant_upi_id,
        bankAccountName: settings.bank_account_name,
        bankAccountNumber: settings.bank_account_number,
        bankIfsc: settings.bank_ifsc,
        bankName: settings.bank_name,
        updatedAt: settings.updated_at,
      },
      razorpayLive: Boolean(rzp),
      razorpayKeyId: rzp ? rzp.keyId : null,
    });
  });

  app.put('/api/admin/payment-settings', requireAdmin, (req, res) => {
    const db = getDb();
    const merchantName =
      typeof req.body?.merchantName === 'string' && req.body.merchantName.trim()
        ? req.body.merchantName.trim()
        : 'SSR Technologies';
    const merchantUpiId =
      typeof req.body?.merchantUpiId === 'string' ? req.body.merchantUpiId.trim() : '';
    const bankAccountName =
      typeof req.body?.bankAccountName === 'string' && req.body.bankAccountName.trim()
        ? req.body.bankAccountName.trim()
        : 'SSR Technologies';
    const bankAccountNumber =
      typeof req.body?.bankAccountNumber === 'string' ? req.body.bankAccountNumber.trim() : '';
    const bankIfsc =
      typeof req.body?.bankIfsc === 'string' ? req.body.bankIfsc.trim().toUpperCase() : '';
    const bankName = typeof req.body?.bankName === 'string' ? req.body.bankName.trim() : '';

    if (merchantUpiId && !isValidUpiId(merchantUpiId)) {
      res.status(400).json({ error: MSG.UPI_ID_INVALID });
      return;
    }
    if (bankIfsc && !isValidIfsc(bankIfsc)) {
      res.status(400).json({ error: MSG.IFSC_INVALID });
      return;
    }
    if (bankAccountNumber && !/^\d{6,20}$/.test(bankAccountNumber)) {
      res.status(400).json({ error: MSG.INVALID_INPUT });
      return;
    }

    db.prepare(
      `UPDATE institute_payment_settings
       SET merchant_name = ?, merchant_upi_id = ?, bank_account_name = ?,
           bank_account_number = ?, bank_ifsc = ?, bank_name = ?, updated_at = datetime('now')
       WHERE id = 1`
    ).run(merchantName, merchantUpiId, bankAccountName, bankAccountNumber, bankIfsc, bankName);

    res.json({ ok: true });
  });

  app.get('/api/admin/payment-orders', requireAdmin, (req, res) => {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const where = status ? 'WHERE po.status = ?' : '';
    const params = status ? [status] : [];

    const rows = db
      .prepare(
        `SELECT po.id, po.order_ref, po.user_id, po.payment_type, po.course_id,
                po.original_amount, po.discount_amount, po.payable_amount,
                po.payment_method, po.provider, po.razorpay_order_id, po.razorpay_payment_id,
                po.utr_reference, po.payer_note, po.status, po.verification_note,
                po.created_at, po.verified_at,
                u.name AS student_name, u.email AS student_email, u.phone AS student_phone,
                c.name AS course_name
         FROM payment_orders po
         JOIN users u ON u.id = po.user_id
         LEFT JOIN courses c ON c.id = po.course_id
         ${where}
         ORDER BY CASE WHEN po.status = 'pending_verification' THEN 0 ELSE 1 END,
                  po.created_at DESC, po.id DESC
         LIMIT 200`
      )
      .all(...params) as Array<{
      id: number;
      order_ref: string;
      user_id: number;
      payment_type: string;
      course_id: number | null;
      original_amount: number;
      discount_amount: number;
      payable_amount: number;
      payment_method: string;
      provider: string;
      razorpay_order_id: string | null;
      razorpay_payment_id: string | null;
      utr_reference: string | null;
      payer_note: string;
      status: string;
      verification_note: string;
      created_at: string;
      verified_at: string | null;
      student_name: string;
      student_email: string | null;
      student_phone: string | null;
      course_name: string | null;
    }>;

    res.json({
      orders: rows.map((r) => ({
        id: r.id,
        orderRef: r.order_ref,
        userId: r.user_id,
        studentName: r.student_name,
        studentEmail: r.student_email,
        studentPhone: r.student_phone,
        paymentType: r.payment_type,
        courseId: r.course_id,
        courseName: r.course_name,
        originalAmount: r.original_amount,
        discountAmount: r.discount_amount,
        payableAmount: r.payable_amount,
        paymentMethod: r.payment_method,
        provider: r.provider,
        razorpayOrderId: r.razorpay_order_id,
        razorpayPaymentId: r.razorpay_payment_id,
        utrReference: r.utr_reference,
        payerNote: r.payer_note,
        status: r.status,
        verificationNote: r.verification_note,
        createdAt: r.created_at,
        verifiedAt: r.verified_at,
      })),
    });
  });

  app.post('/api/admin/payment-orders/:id/verify', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const action = req.body?.action;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ error: MSG.INVALID_INPUT });
      return;
    }

    const order = db
      .prepare(
        `SELECT id, order_ref, user_id, payment_type, course_id, original_amount, discount_amount,
                payable_amount, payment_method, provider, razorpay_order_id, razorpay_payment_id, utr_reference, status
         FROM payment_orders WHERE id = ?`
      )
      .get(id) as unknown as PaymentOrderRow | undefined;

    if (!order) {
      res.status(404).json({ error: MSG.ORDER_NOT_FOUND });
      return;
    }

    if (action === 'reject') {
      if (order.status === 'paid') {
        res.status(400).json({ error: MSG.INVALID_INPUT });
        return;
      }
      db.prepare(
        `UPDATE payment_orders
         SET status = 'rejected', verified_by_admin_id = ?, verification_note = ?, verified_at = datetime('now')
         WHERE id = ?`
      ).run(
        req.auth!.userId,
        note || 'Bank/UPI credit not matched in institute statement.',
        order.id
      );
      res.json({ ok: true, status: 'rejected' });
      return;
    }

    try {
      const gatewayPaymentId = order.utr_reference || order.razorpay_payment_id || order.order_ref;
      const result = fulfillVerifiedOrder(db, order, {
        gatewayName: order.provider,
        gatewayPaymentId,
        adminUserId: req.auth!.userId,
        verificationNote: note || `Verified bank/UPI receipt (${gatewayPaymentId})`,
      });
      res.json({ ok: true, status: 'paid', ...result });
    } catch {
      res.status(500).json({ error: MSG.SERVER_ERROR });
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled API error:', err instanceof Error ? err.message : String(err));
    if (res.headersSent) {
      return;
    }
    res.status(500).json({ error: MSG.SERVER_ERROR });
  });

  return app;
}
