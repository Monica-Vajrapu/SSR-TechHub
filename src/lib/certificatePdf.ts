import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { SSR_LOGO_URL } from '../components/BrandLogo';
import type { CourseCertificate } from '../types';
import { formatDateShort } from './i18n';
import { SITE_CONFIG } from './siteConfig';

function loadImageAsDataUrl(url: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Generates and downloads a print-ready Landscape A4 PDF Certificate of Completion
 * officially issued by SSR Technologies.
 */
export async function downloadCertificatePdf(certificate: CourseCertificate): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 297;
  const pageH = 210;
  const cx = pageW / 2;

  // Soft ivory-white certificate paper backdrop
  doc.setFillColor(253, 254, 254);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Top & bottom brand accent ribbons
  doc.setFillColor(0, 114, 133); // #007285
  doc.rect(0, 0, pageW, 4.5, 'F');
  doc.setFillColor(34, 181, 154); // #22B59A
  doc.rect(0, 4.5, pageW * 0.65, 1.8, 'F');
  doc.setFillColor(104, 199, 112); // #68C770
  doc.rect(pageW * 0.65, 4.5, pageW * 0.35, 1.8, 'F');

  doc.setFillColor(0, 114, 133);
  doc.rect(0, pageH - 4.5, pageW, 4.5, 'F');

  // Double ornamental border frame
  doc.setDrawColor(0, 114, 133);
  doc.setLineWidth(1.1);
  doc.roundedRect(10, 11, pageW - 20, pageH - 22, 3, 3, 'S');

  doc.setDrawColor(34, 181, 154);
  doc.setLineWidth(0.45);
  doc.roundedRect(13.5, 14.5, pageW - 27, pageH - 29, 2, 2, 'S');

  // Corner flourish brackets in brand teal/green
  doc.setDrawColor(104, 199, 112);
  doc.setLineWidth(0.9);
  const corners: Array<[number, number, number, number]> = [
    [13.5, 14.5, 1, 1],
    [pageW - 13.5, 14.5, -1, 1],
    [13.5, pageH - 14.5, 1, -1],
    [pageW - 13.5, pageH - 14.5, -1, -1],
  ];
  for (const [x, y, dx, dy] of corners) {
    doc.line(x, y + dy * 10, x + dx * 10, y + dy * 10);
    doc.line(x + dx * 10, y, x + dx * 10, y + dy * 10);
  }

  // Subtle background watermark
  doc.setTextColor(232, 244, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(54);
  doc.text('SSR TECHNOLOGIES', cx, pageH / 2 + 12, { align: 'center', angle: 24 });

  // Load SSR logo & QR code in parallel
  const qrPayload = [
    'SSR Technologies — Verified Certificate',
    `Certificate ID: ${certificate.certificateCode}`,
    `Student: ${certificate.studentName}`,
    `Student ID: ${certificate.studentIdCode}`,
    `Course: ${certificate.courseName}`,
    `Duration: ${certificate.duration}`,
    `Score: ${certificate.score}/${certificate.totalQuestions} (${certificate.percentage}%)`,
    `Grade: ${certificate.grade}`,
    `Issued: ${formatDateShort(certificate.issuedAt)}`,
    `Address: ${SITE_CONFIG.address}`,
  ].join('\n');

  const [logoAsset, qrDataUrl] = await Promise.all([
    loadImageAsDataUrl(SSR_LOGO_URL),
    QRCode.toDataURL(qrPayload, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => null),
  ]);

  // Header: Logo + SSR Technologies wordmark
  let headerTextX = cx;
  if (logoAsset && logoAsset.height > 0) {
    const logoH = 14;
    const logoW = Math.min(26, (logoAsset.width / logoAsset.height) * logoH);
    const totalW = logoW + 4 + 78;
    const startX = cx - totalW / 2;
    doc.addImage(logoAsset.dataUrl, 'PNG', startX, 22, logoW, logoH);
    headerTextX = startX + logoW + 4;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('SSR TECHNOLOGIES', headerTextX, 30, { align: 'left' });
    doc.setTextColor(0, 114, 133);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('SSR TECHHUB  ·  TRAINING & ASSESSMENT INSTITUTE', headerTextX, 35, { align: 'left' });
  } else {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('SSR TECHNOLOGIES', cx, 30, { align: 'center' });
    doc.setTextColor(0, 114, 133);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('SSR TECHHUB  ·  TRAINING & ASSESSMENT INSTITUTE', cx, 35.5, { align: 'center' });
  }

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${SITE_CONFIG.address}  |  ${SITE_CONFIG.whatsappDisplay}  |  ${SITE_CONFIG.email}`,
    cx,
    42,
    { align: 'center' }
  );

  // Thin ornamental divider below header
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(36, 46, pageW - 36, 46);

  // Certificate Ribbon Title
  doc.setFillColor(0, 114, 133);
  doc.roundedRect(cx - 64, 52, 128, 12, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('CERTIFICATE OF COMPLETION', cx, 59.8, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('This is proudly presented to certify that', cx, 75, { align: 'center' });

  // Student Name
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.text(certificate.studentName, cx, 90, { align: 'center', maxWidth: 230 });

  // Underline beneath Student Name
  doc.setDrawColor(34, 181, 154);
  doc.setLineWidth(0.6);
  doc.line(cx - 68, 94, cx + 68, 94);

  // Student ID badge line
  doc.setTextColor(0, 114, 133);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(`Student ID: ${certificate.studentIdCode}`, cx, 100.5, { align: 'center' });

  // Completion Statement
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text(
    'has successfully completed the entire course curriculum and passed the Comprehensive Final Assessment in',
    cx,
    110.5,
    { align: 'center', maxWidth: 235 }
  );

  // Course Name
  doc.setTextColor(0, 114, 133);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(certificate.courseName, cx, 123.5, { align: 'center', maxWidth: 235 });

  // Structured Assessment Summary Strip
  const stripX = cx - 98;
  const stripY = 131;
  const stripW = 196;
  const stripH = 19;
  doc.setFillColor(241, 248, 249);
  doc.setDrawColor(186, 224, 229);
  doc.setLineWidth(0.4);
  doc.roundedRect(stripX, stripY, stripW, stripH, 2.5, 2.5, 'FD');

  const cols: Array<{ label: string; value: string; x: number }> = [
    { label: 'DURATION', value: certificate.duration, x: stripX + 24 },
    { label: 'MODE', value: certificate.mode, x: stripX + 66 },
    {
      label: 'ASSESSMENT SCORE',
      value: `${certificate.score}/${certificate.totalQuestions} (${certificate.percentage}%)`,
      x: stripX + 116,
    },
    { label: 'GRADE AWARDED', value: certificate.grade, x: stripX + 168 },
  ];

  cols.forEach((col, idx) => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(col.label, col.x, stripY + 6.5, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(col.value, col.x, stripY + 13.5, { align: 'center' });

    if (idx < cols.length - 1) {
      const divX = [stripX + 46, stripX + 86, stripX + 144][idx];
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.line(divX, stripY + 3.5, divX, stripY + stripH - 3.5);
    }
  });

  // Footer Row: Left (Cert ID & Date) · Center (QR Verification) · Right (Seal & Signatory)
  const footerY = 160;

  // Left: Issued metadata
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('CERTIFICATE ID', 30, footerY + 6);
  doc.setTextColor(0, 114, 133);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(certificate.certificateCode, 30, footerY + 12);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('DATE OF ISSUE', 30, footerY + 20);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(formatDateShort(certificate.issuedAt), 30, footerY + 25.5);

  // Center: QR Verification Box
  if (qrDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.roundedRect(cx - 13.5, footerY - 2, 27, 27, 2, 2, 'FD');
    doc.addImage(qrDataUrl, 'PNG', cx - 12, footerY - 0.5, 24, 24);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('SCAN TO VERIFY', cx, footerY + 29, { align: 'center' });
  }

  // Right: Seal + Authorized Signatory
  const sealX = pageW - 92;
  const sealY = footerY + 10;
  doc.setDrawColor(0, 114, 133);
  doc.setLineWidth(0.7);
  doc.circle(sealX, sealY, 10, 'S');
  doc.setDrawColor(34, 181, 154);
  doc.setLineWidth(0.3);
  doc.circle(sealX, sealY, 8.2, 'S');
  doc.setTextColor(0, 114, 133);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.text('SSR', sealX, sealY - 1.5, { align: 'center' });
  doc.text('CERTIFIED', sealX, sealY + 2, { align: 'center' });
  doc.setFontSize(4.8);
  doc.text('VERIFIED', sealX, sealY + 5, { align: 'center' });

  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.45);
  doc.line(pageW - 76, footerY + 14, pageW - 26, footerY + 14);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Authorized Signatory', pageW - 51, footerY + 19.5, { align: 'center' });
  doc.setTextColor(0, 114, 133);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SSR Technologies', pageW - 51, footerY + 24.5, { align: 'center' });

  // Safe filename
  const safeSlug = (certificate.courseSlug || 'course').replace(/[^a-z0-9-]+/gi, '-');
  const safeCode = (certificate.certificateCode || 'SSR-CERT').replace(/[^a-z0-9-]+/gi, '-');
  doc.save(`SSR-Technologies-Certificate-${safeCode}-${safeSlug}.pdf`);
}
