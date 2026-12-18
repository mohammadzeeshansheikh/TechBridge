import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, X } from 'lucide-react';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AiAssistantDrawer() {
  const { isClient } = useAuth();
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Describe your architecture challenge, stack, or budget. I read live consultant data, rank recommendations by tier and match, and only create a lead after you say yes.',
      recommendations: [],
      awaitingConfirmation: false,
    },
  ]);

  const sendQuery = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setLastQuery(trimmed);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/ai/chat', { message: trimmed });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          recommendations: res.recommendations || [],
          awaitingConfirmation: Boolean(res.awaitingConfirmation && res.recommendations?.length > 0),
        },
      ]);
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmLead = async (recs) => {
    if (!isClient) {
      pushToast('Sign in with a Client account first so I can send the matched lead.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.post('/ai/chat', {
        message: lastQuery || 'AI Consultant Recommendation',
        confirmLead: true,
        recommendedConsultantIds: recs.map((r) => r.id),
      });
      setMessages((prev) => [
        ...prev.map((m) => ({ ...m, awaitingConfirmation: false })),
        { role: 'assistant', text: res.reply, recommendations: [], awaitingConfirmation: false },
      ]);
      pushToast('Matched lead sent to recommended consultants.', 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Consultant Advisor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-black shadow-lg hover:bg-slate-800 dark:hover:bg-neutral-200 transition-all text-xs font-semibold"
        >
          <Bot className="w-4 h-4" />
          <span>Consultant Advisor</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-96 max-h-[80vh] flex flex-col bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl shadow-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-blue-700 dark:text-white" />
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Consultant Advisor
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close advisor"
              className="text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-black ml-8'
                    : 'bg-slate-100 dark:bg-neutral-900 text-slate-800 dark:text-neutral-200 mr-4'
                }`}
              >
                <p className="leading-relaxed">{m.text}</p>
                {m.recommendations && m.recommendations.length > 0 && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-neutral-800 space-y-1.5">
                    {m.recommendations.map((rec) => (
                      <Link
                        key={rec.id}
                        to={`/consultants/${rec.id}`}
                        onClick={() => setOpen(false)}
                        className="block p-2 rounded bg-white dark:bg-black border border-slate-200 dark:border-neutral-800 hover:border-blue-500 dark:hover:border-white text-xs"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">{rec.name}</div>
                        <div className="text-slate-500 dark:text-neutral-400">
                          {rec.tier} · {rec.subcategory} · ${rec.hourlyRateUsd}/hr
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                {m.awaitingConfirmation && m.recommendations?.length > 0 && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleConfirmLead(m.recommendations)}
                    className="mt-2.5 w-full py-2 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-xs font-semibold transition-colors"
                  >
                    Yes, Create Free Matched Lead
                  </button>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-slate-500 dark:text-neutral-400">Searching live directory...</p>}
          </div>

          <form onSubmit={sendQuery} className="p-3 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Need Spring Boot sharding help..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-white text-white dark:text-black disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
