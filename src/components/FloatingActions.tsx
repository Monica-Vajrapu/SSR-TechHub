import { Bot, X } from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppUrl } from '../lib/siteConfig';
import { AiAdvisorWidget } from './AiAdvisorWidget';
import { WhatsAppIcon } from './SocialIcons';

export function FloatingActions() {
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <>
      <AiAdvisorWidget open={aiOpen} onClose={() => setAiOpen(false)} />

      <div className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5">
        {/* Direct WhatsApp Button */}
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat directly on WhatsApp"
          className="group inline-flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-900/20 hover:bg-[#1ebe5a] hover:scale-105 active:scale-95 transition-all pl-3.5 pr-4 py-2.5 sm:py-3"
        >
          <WhatsAppIcon className="h-5 w-5 shrink-0" />
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">WhatsApp</span>
        </a>

        {/* AI Course Advisor Toggle Button */}
        <button
          type="button"
          onClick={() => setAiOpen((prev) => !prev)}
          aria-expanded={aiOpen}
          aria-label={aiOpen ? 'Close AI Course Advisor' : 'Open AI Course Advisor'}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white shadow-lg shadow-teal-900/25 hover:brightness-105 hover:scale-105 active:scale-95 transition-all pl-3.5 pr-4 py-2.5 sm:py-3"
        >
          {aiOpen ? (
            <X className="h-5 w-5 shrink-0" />
          ) : (
            <Bot className="h-5 w-5 text-[#c8f7d0] shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
            {aiOpen ? 'Close AI' : 'AI Advisor'}
          </span>
        </button>
      </div>
    </>
  );
}
