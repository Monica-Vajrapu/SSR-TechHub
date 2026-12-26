import { ArrowRight, IdCard, QrCode, X } from 'lucide-react';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

interface IdCardWelcomePopupProps {
  onNavigate: (path: string) => void;
}

export function IdCardWelcomePopup({ onNavigate }: IdCardWelcomePopupProps) {
  const { user, pendingIdCardPrompt, setPendingIdCardPrompt } = useAuth();

  const isOpen = Boolean(user && user.role === 'student' && pendingIdCardPrompt);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingIdCardPrompt(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setPendingIdCardPrompt]);

  if (!isOpen || !user) return null;

  const handleGenerate = () => {
    setPendingIdCardPrompt(false);
    onNavigate('/student#my-id-card');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="id-card-welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={() => setPendingIdCardPrompt(false)}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#007285] via-[#22B59A] to-[#68C770]" />

        <button
          type="button"
          aria-label="Close popup"
          onClick={() => setPendingIdCardPrompt(false)}
          className="absolute top-3.5 right-3.5 h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 space-y-4 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-50 to-emerald-50 border border-teal-200 flex items-center justify-center text-[#007285]">
            <IdCard className="h-7 w-7" />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#008FA3]">
              Welcome, {user.name}
            </p>
            <h2
              id="id-card-welcome-title"
              className="font-display text-xl font-bold text-slate-900"
            >
              Generate Your Student ID Card
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your official SSR TechHub Student ID
              {user.studentIdCode ? (
                <>
                  {' '}
                  <span className="font-mono-tabular font-bold text-[#007285]">
                    {user.studentIdCode}
                  </span>
                </>
              ) : null}{' '}
              is ready! Upload your photo and fill in your course details to generate your CR80 ID
              card with a scannable QR code.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-center justify-center gap-3 text-xs text-slate-700">
            <QrCode className="h-4 w-4 text-[#007285] shrink-0" />
            <span>Exact CR80 size · Front &amp; Back · Downloadable 300 DPI PNG</span>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleGenerate}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#007285] to-[#22B59A] text-white text-sm font-bold hover:brightness-105 transition-all cursor-pointer"
            >
              <span>Generate ID Card</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPendingIdCardPrompt(false)}
              className="px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
