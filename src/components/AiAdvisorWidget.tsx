import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buildWhatsAppUrl } from '../lib/siteConfig';
import { WhatsAppIcon } from './SocialIcons';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

const STARTER_QUESTIONS = [
  'Best course for beginners?',
  'Python & Full Stack fees?',
  'Computer Lab ₹500 offer details?',
  'Tally & MS Office batch info?',
];

export function AiAdvisorWidget({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Namaste! I am the SSR TechHub AI Course Advisor. Ask me about any of our 13 courses, fees, duration, modules, or the ₹500 Computer Lab Membership in English or Telugu/Tenglish!',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'Unable to reach the AI Course Advisor right now. You can also chat with us directly on WhatsApp.',
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Network error while reaching the AI Course Advisor. Please try again or reach us on WhatsApp.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed bottom-20 right-3 sm:right-5 z-50 w-[calc(100vw-1.5rem)] max-w-[390px] h-[520px] max-h-[calc(100dvh-7rem)] rounded-2xl bg-white border border-teal-200 shadow-2xl flex flex-col overflow-hidden popup-enter"
      role="dialog"
      aria-modal="false"
      aria-label="SSR TechHub AI Course Advisor"
    >
      {/* Header styled with SSR TechHub Logo Gradient */}
      <div className="bg-gradient-to-r from-[#007285] via-[#008FA3] to-[#22B59A] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
            <Bot className="h-5 w-5 text-[#c8f7d0]" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-tight truncate flex items-center gap-1.5">
              <span>SSR AI Course Advisor</span>
              <Sparkles className="h-3.5 w-3.5 text-[#c8f7d0] shrink-0" />
            </p>
            <p className="text-[11px] text-cyan-100 truncate">
              Courses · Fees · Lab Pass · English / తెలుగు
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Course Advisor"
          className="h-8 w-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-gradient-to-b from-cyan-50/50 via-white to-emerald-50/30">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-[#008FA3] to-[#22B59A] text-white rounded-br-sm shadow-xs'
                  : msg.isError
                    ? 'bg-amber-50 border border-amber-200 text-amber-900 rounded-bl-sm'
                    : 'bg-white border border-teal-100 text-slate-800 rounded-bl-sm shadow-xs'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-white border border-teal-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-xs flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#008FA3] animate-bounce [animation-delay:-0.2s]" />
              <span className="h-2 w-2 rounded-full bg-[#22B59A] animate-bounce [animation-delay:-0.1s]" />
              <span className="h-2 w-2 rounded-full bg-[#68C770] animate-bounce" />
            </div>
          </div>
        )}

        {/* Quick starter prompts */}
        {messages.length === 1 && !sending && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="text-left text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-teal-200 text-[#007285] hover:bg-teal-50 hover:border-[#008FA3] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* WhatsApp Direct Handoff Strip */}
      <div className="px-4 py-1.5 bg-emerald-50/70 border-t border-teal-100 flex items-center justify-between gap-2 text-[11px] text-slate-600 shrink-0">
        <span>Need batch timings or human help?</span>
        <a
          href={buildWhatsAppUrl('Hello SSR TechHub! I would like counseling about courses and batch timings.')}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
        >
          <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
          <span>WhatsApp Us</span>
        </a>
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about courses, fees, lab pass..."
          aria-label="Message SSR TechHub AI Course Advisor"
          maxLength={1000}
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#22B59A]/40 focus:border-[#008FA3]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="h-10 w-10 rounded-xl bg-gradient-to-r from-[#008FA3] to-[#22B59A] text-white flex items-center justify-center hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
