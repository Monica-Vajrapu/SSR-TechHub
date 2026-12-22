import { CheckCircle2, X } from 'lucide-react';
import type { Membership } from '../types';
import { BrandLogo } from './BrandLogo';
import { PaymentGatewayPanel } from './PaymentGatewayPanel';

interface MockRazorpayModalProps {
  studentName: string;
  studentEmail?: string | null;
  studentPhone?: string | null;
  onSuccess: (membership: Membership) => void;
  onCancel: () => void;
}

export function MockRazorpayModal({
  studentName,
  studentEmail,
  studentPhone,
  onSuccess,
  onCancel,
}: MockRazorpayModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="razorpay-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-cyan-600 shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" onDark />
            <div>
              <h2 id="razorpay-modal-title" className="text-sm font-semibold">
                Computer Lab Membership Checkout
              </h2>
              <p className="text-xs text-slate-300">
                1 Year Validity · Verified Real Payment Required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close checkout"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto">
          {/* Amount Summary */}
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Payable Total</p>
              <p className="text-2xl font-bold text-slate-900 font-mono-tabular">₹500</p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p className="font-medium text-slate-900">{studentName}</p>
              <p>{studentPhone || studentEmail || 'Student Account'}</p>
            </div>
          </div>

          <div className="px-6 py-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Sequential ID (e.g. SSR-M-000101)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>30 Free Computer Lab Hours</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>10% Course Fee Discount</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Downloadable Front &amp; Back Card</span>
              </div>
            </div>

            <PaymentGatewayPanel
              paymentType="membership"
              itemTitle="Computer Lab Membership (1 Year)"
              payableAmount={500}
              studentName={studentName}
              studentEmail={studentEmail}
              studentPhone={studentPhone}
              onVerifiedPaid={(result) => {
                if (result.membership) {
                  onSuccess(result.membership);
                } else {
                  onCancel();
                }
              }}
            />

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
