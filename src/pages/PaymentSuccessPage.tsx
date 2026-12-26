import { ArrowRight, CheckCircle2, Clock, Home, IdCard, LayoutDashboard, Sparkles } from 'lucide-react';
import { formatINR } from '../lib/i18n';

interface PaymentSuccessPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

export function PaymentSuccessPage({ queryString, onNavigate }: PaymentSuccessPageProps) {
  const params = new URLSearchParams(queryString);
  const status = params.get('status') === 'pending' ? 'pending' : 'unlocked';
  const type = params.get('type') === 'membership' ? 'membership' : 'course';
  const title = params.get('title') || (type === 'membership' ? 'Computer Lab Membership' : 'Course');
  const slug = params.get('slug') || '';
  const ref = params.get('ref') || '';
  const amountRaw = Number(params.get('amount') || 0);
  const amount = Number.isFinite(amountRaw) && amountRaw > 0 ? amountRaw : 0;

  const isUnlocked = status === 'unlocked';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div
        className={`rounded-2xl border bg-white p-8 sm:p-10 text-center space-y-6 shadow-xs ${
          isUnlocked ? 'border-emerald-200' : 'border-cyan-200'
        }`}
      >
        {/* Celebration Banner */}
        <div className="text-5xl sm:text-6xl leading-none select-none" aria-hidden="true">
          {isUnlocked ? '🎉🎊🥳' : '🎉✨🙌'}
        </div>

        <div
          className={`w-14 h-14 rounded-full border flex items-center justify-center mx-auto ${
            isUnlocked
              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
              : 'bg-cyan-50 border-cyan-200 text-cyan-700'
          }`}
        >
          {isUnlocked ? (
            <CheckCircle2 className="h-8 w-8" />
          ) : (
            <Clock className="h-7 w-7" />
          )}
        </div>

        <div className="space-y-2">
          <p
            className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
              isUnlocked ? 'text-emerald-700' : 'text-cyan-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isUnlocked
                ? type === 'membership'
                  ? 'Payment Successful · Membership Activated! 🎊'
                  : 'Payment Successful · Course Unlocked! 🎊'
                : 'Transfer Submitted · Verification In Progress! 🎉'}
            </span>
          </p>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isUnlocked
              ? type === 'membership'
                ? 'Thank You! Your Membership Pass Is Active! 🎉'
                : `Thank You! ${title} Is Unlocked! 🎉`
              : `Thank You! Your ${title} Payment Is Submitted! 🎉`}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
            {isUnlocked
              ? type === 'membership'
                ? 'మీ చెల్లింపు విజయవంతమైంది! మీ కంప్యూటర్ ల్యాబ్ మెంబర్‌షిప్ కార్డ్ యాక్టివేట్ అయింది. 🥳'
                : 'చెల్లింపు విజయవంతమైంది! మీ కోర్సు మాడ్యూల్స్ మరియు టెస్ట్‌లు అన్నీ అన్‌లాక్ అయ్యాయి. 🥳'
              : 'మీ చెల్లింపు UTR వివరాలు అడ్మిన్ పరిశీలనకు పంపబడ్డాయి. బ్యాంక్ నిర్ధారణ పూర్తవగానే కోర్సు ఆటోమేటిక్‌గా అన్‌లాక్ అవుతుంది.'}
          </p>
        </div>

        {/* Receipt Summary */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 text-xs sm:text-sm space-y-2 text-left max-w-md mx-auto">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Item</span>
            <span className="font-semibold text-slate-900 text-right">{title}</span>
          </div>
          {amount > 0 && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Amount</span>
              <span className="font-mono-tabular font-bold text-slate-900">{formatINR(amount)}</span>
            </div>
          )}
          {ref && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Reference / UTR</span>
              <span className="font-mono-tabular font-semibold text-slate-800">{ref}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <span className="text-slate-500">Access Status</span>
            <span
              className={`font-semibold ${isUnlocked ? 'text-emerald-700' : 'text-amber-700'}`}
            >
              {isUnlocked ? 'Unlocked & Ready 🚀' : 'Pending Bank Confirmation'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          {isUnlocked && type === 'course' && slug ? (
            <button
              type="button"
              onClick={() => onNavigate(`/courses/${encodeURIComponent(slug)}`)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              <span>Open Course Modules &amp; Tests</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/student')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Go to Student Dashboard</span>
            </button>
          )}

          {isUnlocked && type === 'course' && (
            <button
              type="button"
              onClick={() => onNavigate('/student#my-id-card')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-semibold hover:brightness-105 transition-all"
            >
              <IdCard className="h-4 w-4" />
              <span>Generate Student ID Card</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <Home className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
