import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AlertPopup } from './AlertPopup';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/i18n';
import { loadRazorpayScript } from '../lib/razorpay';
import type {
  Membership,
  PaymentGatewayConfig,
  PaymentOrderRecord,
} from '../types';

export interface PaymentVerifiedResult {
  paymentId: string;
  paidFee?: number;
  membership?: Membership | null;
}

interface PaymentGatewayPanelProps {
  paymentType: 'course_enrollment' | 'membership';
  courseId?: number;
  itemTitle: string;
  payableAmount: number;
  studentName: string;
  studentEmail?: string | null;
  studentPhone?: string | null;
  onVerifiedPaid: (result: PaymentVerifiedResult) => void;
  onUtrSubmitted?: (result: {
    orderRef: string;
    utrReference: string;
    payableAmount: number;
  }) => void;
}

type PayMethod = 'qr' | 'upi' | 'netbanking' | 'card';

interface CreatedOrderState {
  mode: 'razorpay_live' | 'direct_upi' | 'bank_transfer';
  orderRef: string;
  payableAmount: number;
  upiIntentUrl?: string;
  qrDataUrl?: string;
  merchantUpiId?: string;
  merchantName?: string;
  bankDetails?: {
    accountName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
  };
}

export function PaymentGatewayPanel({
  paymentType,
  courseId,
  itemTitle,
  payableAmount,
  studentName,
  studentEmail,
  studentPhone,
  onVerifiedPaid,
  onUtrSubmitted,
}: PaymentGatewayPanelProps) {
  const [config, setConfig] = useState<PaymentGatewayConfig | null>(null);
  const [existingOrders, setExistingOrders] = useState<PaymentOrderRecord[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [method, setMethod] = useState<PayMethod>('qr');
  const [activeOrder, setActiveOrder] = useState<CreatedOrderState | null>(null);
  const [creatingOrder, setCreatingOrder] = useState(false);

  const [utrInput, setUtrInput] = useState('');
  const [payerNote, setPayerNote] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [paymentAlert, setPaymentAlert] = useState<{ title: string; message: string; variant?: 'error' | 'warning' } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadGatewayAndOrders = useCallback(async () => {
    try {
      const [cfg, ordRes] = await Promise.all([
        apiRequest<PaymentGatewayConfig>('/api/payments/gateway-config'),
        apiRequest<{ orders: PaymentOrderRecord[] }>('/api/student/payment-orders'),
      ]);
      setConfig(cfg);
      const relevant = ordRes.orders.filter((o) =>
        paymentType === 'course_enrollment'
          ? o.paymentType === 'course_enrollment' && o.courseId === courseId
          : o.paymentType === 'membership'
      );
      setExistingOrders(relevant);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load payment gateway.');
    } finally {
      setLoadingInit(false);
    }
  }, [paymentType, courseId]);

  useEffect(() => {
    loadGatewayAndOrders();
  }, [loadGatewayAndOrders]);

  const copyText = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 1600);
    });
  };

  const pendingOrder = existingOrders.find((o) => o.status === 'pending_verification');
  const latestRejected = existingOrders[0]?.status === 'rejected' ? existingOrders[0] : null;

  const initiateOrder = async (selectedMethod: PayMethod) => {
    setError(null);
    setStatusMessage(null);
    setCreatingOrder(true);
    try {
      const res = await apiRequest<{
        mode: 'razorpay_live' | 'direct_upi' | 'bank_transfer';
        orderRef: string;
        razorpayOrderId?: string;
        razorpayKeyId?: string;
        amountPaise?: number;
        currency?: string;
        payableAmount: number;
        upiIntentUrl?: string;
        qrDataUrl?: string;
        merchantUpiId?: string;
        merchantName?: string;
        bankDetails?: {
          accountName: string;
          accountNumber: string;
          ifsc: string;
          bankName: string;
        };
      }>('/api/payments/orders', {
        method: 'POST',
        body: JSON.stringify({
          paymentType,
          courseId,
          paymentMethod: selectedMethod,
        }),
      });

      if (res.mode === 'razorpay_live' && res.razorpayKeyId && res.razorpayOrderId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError(
            'Unable to load Razorpay Checkout script. Please check your internet connection and retry.'
          );
          return;
        }

        const rzp = new window.Razorpay({
          key: res.razorpayKeyId,
          amount: res.amountPaise || payableAmount * 100,
          currency: res.currency || 'INR',
          name: 'SSR Technologies',
          description: itemTitle,
          order_id: res.razorpayOrderId,
          prefill: {
            name: studentName,
            email: studentEmail || undefined,
            contact: studentPhone || undefined,
            method: selectedMethod === 'qr' ? 'upi' : selectedMethod,
          },
          theme: { color: '#0e7490' },
          handler: async (rzpResponse) => {
            try {
              const verified = await apiRequest<{
                ok: boolean;
                paymentId: string;
                enrollment?: { paidFee: number } | null;
                membership?: Membership | null;
              }>('/api/payments/razorpay/verify', {
                method: 'POST',
                body: JSON.stringify({
                  orderRef: res.orderRef,
                  razorpay_order_id: rzpResponse.razorpay_order_id,
                  razorpay_payment_id: rzpResponse.razorpay_payment_id,
                  razorpay_signature: rzpResponse.razorpay_signature,
                }),
              });
              onVerifiedPaid({
                paymentId: verified.paymentId,
                paidFee: verified.enrollment?.paidFee ?? res.payableAmount,
                membership: verified.membership ?? null,
              });
            } catch (err) {
              const msg =
                err instanceof Error
                  ? err.message
                  : 'Payment signature verification failed. Contact support with your Payment ID.';
              setError(msg);
              setPaymentAlert({ title: 'Payment Verification Failed', message: msg, variant: 'error' });
            }
          },
          modal: {
            ondismiss: () => {
              const msg =
                'Payment window closed before completion. Course remains locked until payment is completed. / చెల్లింపు పూర్తి కాలేదు.';
              setError(msg);
              setPaymentAlert({ title: 'Payment Not Completed', message: msg, variant: 'warning' });
            },
          },
        });
        rzp.on?.('payment.failed', (failRes) => {
          const msg =
            failRes?.error?.description ||
            'Payment failed at the bank or gateway. No money was deducted (or will be auto-refunded).';
          setError(msg);
          setPaymentAlert({ title: 'Payment Failed', message: msg, variant: 'error' });
        });
        rzp.open();
        return;
      }

      setActiveOrder({
        mode: res.mode,
        orderRef: res.orderRef,
        payableAmount: res.payableAmount,
        upiIntentUrl: res.upiIntentUrl,
        qrDataUrl: res.qrDataUrl,
        merchantUpiId: res.merchantUpiId,
        merchantName: res.merchantName,
        bankDetails: res.bankDetails,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize payment order.');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setError(null);
    setStatusMessage(null);
    const cleanUtr = utrInput.trim();
    if (!cleanUtr) {
      const msg = 'Please enter your 12-digit Bank UTR / UPI Reference number.';
      setError(msg);
      setPaymentAlert({ title: 'UTR Number Required', message: msg, variant: 'warning' });
      return;
    }
    if (cleanUtr.length < 10 || cleanUtr.length > 24) {
      const msg = 'Enter a valid 10 to 24 character Bank UTR / UPI Reference number.';
      setError(msg);
      setPaymentAlert({ title: 'Invalid UTR Reference', message: msg, variant: 'error' });
      return;
    }
    setSubmittingUtr(true);

    try {
      const res = await apiRequest<{
        status: string;
        orderRef: string;
        utrReference: string;
        message?: string;
      }>('/api/payments/submit-utr', {
        method: 'POST',
        body: JSON.stringify({
          orderRef: activeOrder.orderRef,
          utrReference: cleanUtr,
          payerNote: payerNote.trim(),
        }),
      });
      setStatusMessage(
        res.message ||
          'UTR submitted! Awaiting institute bank confirmation before unlocking access.'
      );
      const submittedAmount = activeOrder.payableAmount;
      setActiveOrder(null);
      setUtrInput('');
      setPayerNote('');
      await loadGatewayAndOrders();
      onUtrSubmitted?.({
        orderRef: res.orderRef,
        utrReference: res.utrReference,
        payableAmount: submittedAmount,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit UTR.');
    } finally {
      setSubmittingUtr(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="py-8 text-center text-xs text-slate-500">
        Loading payment gateway options...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Gateway Mode Status */}
      {config && (
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
            config.razorpayLive
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-cyan-200 bg-cyan-50 text-cyan-950'
          }`}
        >
          {config.razorpayLive ? (
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
              <span>
                <strong>Live Razorpay Gateway Connected:</strong> Real INR transfers via UPI QR
                Scanner, UPI Apps, NetBanking &amp; Cards settle directly to SSR Technologies and
                unlock immediately on cryptographic verification.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-cyan-700 mt-0.5 shrink-0" />
              <span>
                <strong>Direct Bank / UPI Transfer Mode:</strong> Scan the institute QR or transfer
                to the institute bank account, then submit your <strong>12-digit Bank UTR</strong>.
                Access unlocks only after the real credit is verified (or connect{' '}
                <code className="bg-white px-1 rounded border border-cyan-200">
                  RAZORPAY_KEY_ID
                </code>{' '}
                &amp;{' '}
                <code className="bg-white px-1 rounded border border-cyan-200">
                  RAZORPAY_KEY_SECRET
                </code>{' '}
                for instant automated Card/NetBanking/UPI).
              </span>
            </div>
          )}
        </div>
      )}

      {/* Pending UTR Verification Banner */}
      {pendingOrder && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-2.5 text-xs text-amber-950">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
              <Clock className="h-4 w-4 shrink-0" />
              Payment Verification Pending / చెల్లింపు నిర్ధారణ పెండింగ్‌లో ఉంది
            </span>
            <button
              type="button"
              onClick={async () => {
                await loadGatewayAndOrders();
                const latest = await apiRequest<{ orders: PaymentOrderRecord[] }>(
                  '/api/student/payment-orders'
                );
                const paidMatch = latest.orders.find(
                  (o) => o.orderRef === pendingOrder.orderRef && o.status === 'paid'
                );
                if (paidMatch) {
                  onVerifiedPaid({
                    paymentId: paidMatch.utrReference || paidMatch.orderRef,
                    paidFee: paidMatch.payableAmount,
                  });
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-100"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Refresh Status</span>
            </button>
          </div>
          <p className="leading-relaxed">
            Order <span className="font-mono-tabular font-semibold">{pendingOrder.orderRef}</span> ·
            UTR <span className="font-mono-tabular font-semibold">{pendingOrder.utrReference}</span>{' '}
            for <span className="font-mono-tabular font-semibold">{formatINR(pendingOrder.payableAmount)}</span>.
            Once the institute confirms the credit in the bank/UPI account, this will unlock automatically.
          </p>
        </div>
      )}

      {latestRejected && !pendingOrder && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-1">
          <p className="font-semibold">
            Previous UTR ({latestRejected.utrReference}) Could Not Be Verified
          </p>
          <p>{latestRejected.verificationNote || 'Transfer was not found in bank statement.'}</p>
        </div>
      )}

      {/* 4 Real Payment Methods Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Choose Real Payment Option / చెల్లింపు విధానం ఎంచుకోండి
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'qr', label: 'Scanner QR', icon: QrCode },
              { id: 'upi', label: 'UPI App', icon: Smartphone },
              { id: 'netbanking', label: 'NetBanking', icon: Landmark },
              { id: 'card', label: 'Card', icon: CreditCard },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMethod(id);
                setActiveOrder(null);
                setError(null);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                method === id
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Razorpay Single CTA when Razorpay Keys are active */}
      {config?.razorpayLive && (
        <button
          type="button"
          onClick={() => initiateOrder(method)}
          disabled={creatingOrder}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 disabled:opacity-60 transition-colors"
        >
          <Lock className="h-4 w-4" />
          <span>
            {creatingOrder
              ? 'Opening Live Razorpay...'
              : `Pay ${formatINR(payableAmount)} via Live Razorpay (${method.toUpperCase()})`}
          </span>
        </button>
      )}

      {/* Direct Merchant UPI / Bank Transfer flow when Razorpay Keys are not configured */}
      {config && !config.razorpayLive && (
        <div className="space-y-4">
          {method === 'card' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2 leading-relaxed">
              <p className="font-semibold text-amber-900">
                Card Gateway Requires Live Razorpay Merchant Keys
              </p>
              <p>
                To securely transfer real money from a Visa, Mastercard, or RuPay Debit/Credit Card
                with bank OTP, add <code className="bg-white px-1 rounded">RAZORPAY_KEY_ID</code>{' '}
                and <code className="bg-white px-1 rounded">RAZORPAY_KEY_SECRET</code> in server
                secrets.
              </p>
              <p>
                Without Razorpay keys, please use <strong>Scanner QR</strong>,{' '}
                <strong>UPI App</strong>, or <strong>NetBanking (IMPS/NEFT)</strong> to send real
                money directly to the institute&apos;s bank account.
              </p>
            </div>
          )}

          {(method === 'qr' || method === 'upi') && !config.directUpiConfigured && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <p className="font-semibold text-slate-900">
                Institute Merchant UPI ID Not Configured Yet
              </p>
              <p>
                An Administrator must enter SSR Technologies&apos; real UPI ID (VPA) inside{' '}
                <strong>Admin Console → Payments &amp; Bank</strong> (or set{' '}
                <code className="bg-white px-1 rounded border border-slate-200">
                  MERCHANT_UPI_ID
                </code>
                ) before a real payment QR code can be generated.
              </p>
            </div>
          )}

          {method === 'netbanking' && !config.bankTransferConfigured && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <p className="font-semibold text-slate-900">
                Institute Bank Account Not Configured Yet
              </p>
              <p>
                An Administrator must configure SSR Technologies&apos; real Bank Account Number and
                IFSC inside <strong>Admin Console → Payments &amp; Bank</strong> (or connect live
                Razorpay keys) to accept NetBanking / IMPS / NEFT transfers.
              </p>
            </div>
          )}

          {/* Generate Real QR / UPI / Bank Order CTA */}
          {!activeOrder &&
            (((method === 'qr' || method === 'upi') && config.directUpiConfigured) ||
              (method === 'netbanking' && config.bankTransferConfigured)) && (
              <button
                type="button"
                onClick={() => initiateOrder(method)}
                disabled={creatingOrder}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 disabled:opacity-60 transition-colors"
              >
                {method === 'qr' && <QrCode className="h-4 w-4" />}
                {method === 'upi' && <Smartphone className="h-4 w-4" />}
                {method === 'netbanking' && <Landmark className="h-4 w-4" />}
                <span>
                  {creatingOrder
                    ? 'Generating Payment Details...'
                    : method === 'qr'
                      ? `Show Real Payment QR (${formatINR(payableAmount)})`
                      : method === 'upi'
                        ? `Pay ${formatINR(payableAmount)} via UPI App`
                        : `Get Bank Details for ${formatINR(payableAmount)} Transfer`}
                </span>
              </button>
            )}

          {/* Active Direct UPI QR / Intent + UTR Form */}
          {activeOrder && activeOrder.mode === 'direct_upi' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Order Ref: <span className="font-mono-tabular text-slate-900">{activeOrder.orderRef}</span>
                </span>
                <span className="font-mono-tabular font-bold text-cyan-700">
                  {formatINR(activeOrder.payableAmount)}
                </span>
              </div>

              {activeOrder.qrDataUrl && (
                <div className="flex flex-col items-center bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                  <img
                    src={activeOrder.qrDataUrl}
                    alt={`UPI Payment QR Code for ${activeOrder.merchantUpiId}`}
                    className="w-48 h-48 object-contain"
                  />
                  <p className="text-xs font-semibold text-slate-900 text-center">
                    Scan with PhonePe, Google Pay, Paytm or BHIM
                  </p>
                  <p className="text-[11px] text-slate-500 text-center">
                    Transfers {formatINR(activeOrder.payableAmount)} directly from your bank to{' '}
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {activeOrder.merchantUpiId}
                    </span>
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2.5 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px]">Recipient UPI ID</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {activeOrder.merchantUpiId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('upi', activeOrder.merchantUpiId || '')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  {copiedField === 'upi' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedField === 'upi' ? 'Copied' : 'Copy UPI'}</span>
                </button>
              </div>

              {activeOrder.upiIntentUrl && (
                <a
                  href={activeOrder.upiIntentUrl}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-cyan-600 bg-white text-cyan-800 text-xs font-semibold hover:bg-cyan-50 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open UPI App on Mobile ({formatINR(activeOrder.payableAmount)})</span>
                </a>
              )}

              <form onSubmit={handleSubmitUtr} className="space-y-3 pt-2 border-t border-slate-200">
                <div>
                  <label
                    htmlFor="utr-input"
                    className="block text-xs font-semibold text-slate-800 mb-1"
                  >
                    Enter 12-Digit UPI Ref / UTR Number after paying *
                  </label>
                  <input
                    id="utr-input"
                    type="text"
                    required
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 435219876543"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="payer-note-input"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Sender UPI / Bank Name (Optional)
                  </label>
                  <input
                    id="payer-note-input"
                    type="text"
                    value={payerNote}
                    onChange={(e) => setPayerNote(e.target.value)}
                    placeholder="e.g. Sent via PhonePe SBI"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingUtr}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-cyan-700 disabled:opacity-60 transition-colors"
                >
                  {submittingUtr ? 'Submitting UTR...' : 'Submit UTR for Bank Verification'}
                </button>
              </form>
            </div>
          )}

          {/* Active Direct NetBanking IMPS / NEFT Transfer + UTR Form */}
          {activeOrder && activeOrder.mode === 'bank_transfer' && activeOrder.bankDetails && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Order Ref: <span className="font-mono-tabular text-slate-900">{activeOrder.orderRef}</span>
                </span>
                <span className="font-mono-tabular font-bold text-cyan-700">
                  {formatINR(activeOrder.payableAmount)}
                </span>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
                <div className="px-3 py-2 flex items-center justify-between">
                  <span className="text-slate-500">Account Name</span>
                  <span className="font-semibold text-slate-900">
                    {activeOrder.bankDetails.accountName}
                  </span>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-500">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {activeOrder.bankDetails.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('acct', activeOrder.bankDetails?.accountNumber || '')}
                      className="text-cyan-700 font-semibold"
                    >
                      {copiedField === 'acct' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-500">IFSC Code</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {activeOrder.bankDetails.ifsc}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('ifsc', activeOrder.bankDetails?.ifsc || '')}
                      className="text-cyan-700 font-semibold"
                    >
                      {copiedField === 'ifsc' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                {activeOrder.bankDetails.bankName && (
                  <div className="px-3 py-2 flex items-center justify-between">
                    <span className="text-slate-500">Bank Name</span>
                    <span className="font-medium text-slate-900">
                      {activeOrder.bankDetails.bankName}
                    </span>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmitUtr} className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="bank-utr-input"
                    className="block text-xs font-semibold text-slate-800 mb-1"
                  >
                    Enter IMPS / NEFT / RTGS UTR Number after transfer *
                  </label>
                  <input
                    id="bank-utr-input"
                    type="text"
                    required
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. HDFCN42091827364"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingUtr}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-cyan-700 disabled:opacity-60 transition-colors"
                >
                  {submittingUtr ? 'Submitting UTR...' : 'Submit Bank UTR for Verification'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
        >
          {error}
        </div>
      )}

      <AlertPopup
        open={Boolean(paymentAlert)}
        variant={paymentAlert?.variant || 'error'}
        title={paymentAlert?.title || 'Payment Issue'}
        message={paymentAlert?.message || ''}
        primaryLabel="Retry Payment"
        onClose={() => setPaymentAlert(null)}
      />
    </div>
  );
}
