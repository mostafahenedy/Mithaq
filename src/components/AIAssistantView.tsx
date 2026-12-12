import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Volume2,
  VolumeX,
  Paperclip,
  RefreshCw,
  FileText,
  ArrowLeft,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { ChatMessage, User } from '../types';
import { MITHAQ_LOGO_SRC } from './BrandLogo';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../utils/authToken';

interface AIAssistantViewProps {
  user: User;
  onClose?: () => void;
  isModal?: boolean;
  onUpgradeClick?: () => void;
  onUpdateUser?: (updated: User) => void;
}

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  user,
  onClose,
  isModal = false,
  onUpgradeClick,
  onUpdateUser
}) => {
  const { lang, isAr, tx, formatPrice } = useLanguage();
  const firstName = user.name.split(' ')[0];

  const createWelcomeMsg = (): ChatMessage => ({
    id: 'msg-1',
    sender: 'anis',
    text: isAr
      ? `أهلاً بك يا ${firstName} في ميثاق. أنا "مستشارك الذكي" للإرشاد الأسري والتربوي والدعم الأولي.\n\nسأستمع إليك وأساعدك على فهم الموقف والخطوة التالية. هذه الخدمة ليست تشخيصاً أو علاجاً طبياً. كيف أساندك اليوم؟`
      : `Welcome ${firstName} to Mithaq. I am Your Smart Advisor for family and relationships.\n\nI am here to listen in complete confidence and offer evidence-based marital, parenting, and emotional guidance. How can I support you today?`,
    timestamp: tx('الآن', 'Now'),
    sources: isAr
      ? ['منهجية ميثاق للتفاهم والسكينة الزوجية', 'توصيات الاستشاريين المعتمدين لدى ميثاق']
      : ['Mithaq Marital Harmony Framework', 'Certified Family Specialist Guidelines'],
    suggestedActions: isAr
      ? [
          'تأهيل ومصادقة المقبلين على الزواج',
          'حل خلاف زوجي حول الحوار اليومي',
          'نصائح للتعامل مع المراهقين',
          'تمارين تخفيف التوتر والحد من الغضب'
        ]
      : [
          'Pre-marriage compatibility checklist',
          'Resolve a daily marital communication conflict',
          'Guidance for communicating with teenagers',
          'De-escalation & stress-relief exercises'
        ]
  });

  const [messages, setMessages] = useState<ChatMessage[]>([createWelcomeMsg()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [freeRemaining, setFreeRemaining] = useState<number>(user.dailyAiRemaining ?? 5);
  const [paywallBlocked, setPaywallBlocked] = useState(false);
  const [safetyAlertVisible, setSafetyAlertVisible] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(prev => (prev.length === 1 && prev[0].id === 'msg-1' ? [createWelcomeMsg()] : prev));
  }, [lang]);

  useEffect(() => {
    if (!user.isAuthenticated) return;
    apiFetch('/api/ai/history')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.messages && data.messages.length > 0) {
          setMessages(data.messages);
        }
      })
      .catch(() => {});
  }, [user.id, user.isAuthenticated]);

  useEffect(() => {
    if (typeof user.dailyAiRemaining === 'number') {
      setFreeRemaining(user.dailyAiRemaining);
      setPaywallBlocked(user.subscription === 'free' && user.role !== 'admin' && user.dailyAiRemaining <= 0);
    }
    if (user.subscription !== 'free' || user.role === 'admin') {
      setPaywallBlocked(false);
    }
  }, [user.dailyAiRemaining, user.subscription, user.role]);

  const quickPrompts = isAr
    ? [
        { label: 'حل خلاف زوجي', text: 'كيف أفتح حواراً هادئاً مع زوجي حول تقسيم وقت العمل والبيت دون أن يتحول النقاش إلى شجار؟' },
        { label: 'عناد المراهقين', text: 'ابني عمره 12 سنة ويقضي وقتاً طويلاً على الشاشات، كيف أتعامل مع عناده برفق وحزم؟' },
        { label: 'إدارة الغضب', text: 'ما هي الخطوات الفورية للتحكم بالغضب والانفعال عند اشتداد النقاش الأسري؟' },
        { label: 'تعزيز الحب', text: 'كيف نجدد العاطفة والاهتمام بين الزوجين بعد مرور عدة سنوات على الزواج؟' }
      ]
    : [
        { label: 'Marital Dialogue', text: 'How can I start a calm conversation with my spouse about balancing work and home without turning it into an argument?' },
        { label: 'Teen Screen Time', text: 'My 12-year-old spends too much time on screens. How can I handle stubbornness calmly and firmly?' },
        { label: 'Anger Control', text: 'What immediate steps help calm down anger during a heated family discussion?' },
        { label: 'Rekindle Warmth', text: 'How can couples refresh emotional closeness and appreciation after several years of marriage?' }
      ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = textToSend || input;
    if (!messageContent.trim() && !attachedFile) return;

    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: attachedFile ? `[${tx('مرفق تحليلي', 'Attachment')}]\n${messageContent}` : messageContent,
      timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setAttachedFile(null);
    setLoading(true);

    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          messages: newMessages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text
          })),
          userContext: {
            name: user.name,
            subscription: user.subscription,
            familyMembers: user.familyMembers
          }
        })
      });

      const data = await res.json();

      if (res.status === 402 || data.error === 'PAYWALL_LIMIT_REACHED') {
        setPaywallBlocked(true);
        setFreeRemaining(0);
        if (onUpdateUser) onUpdateUser({ ...user, dailyAiRemaining: 0 });
        return;
      }

      if (typeof data.remainingMessages === 'number') {
        setFreeRemaining(data.remainingMessages);
        if (onUpdateUser) onUpdateUser({ ...user, dailyAiRemaining: data.remainingMessages });
        if (data.remainingMessages <= 0 && user.subscription === 'free') {
          setPaywallBlocked(true);
        }
      } else if (user.subscription === 'free' && user.role !== 'admin') {
        const nextRem = Math.max(0, freeRemaining - 1);
        setFreeRemaining(nextRem);
        if (nextRem <= 0) setPaywallBlocked(true);
      }

      if (data.safetyAlert) {
        setSafetyAlertVisible(true);
      }

      const anisMsg: ChatMessage = {
        id: `anis-${Date.now()}`,
        sender: 'anis',
        text: data.reply || tx('أعتذر، حدث تعثر بسيط. مستشارك الذكي في خدمتك دائماً.', 'Sorry, a minor interruption occurred. Your Smart Advisor is always here to help.'),
        timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
        sources: data.sources || [tx('ميثاق - دليل التفاهم الأسري', 'Mithaq Family Harmony Guide')],
        suggestedActions: data.suggestedActions || [tx('حجز جلسة استشارة أسرية مع أخصائي', 'Book a session with a specialist')]
      };

      setMessages(prev => [...prev, anisMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'anis',
          text: tx(
            'أعتذر عن هذا الخلل الفني المؤقت. مستشارك الذكي هنا لدعمك دائماً، يمكنك المحاولة مرة أخرى الآن.',
            'Apologies for the brief technical hiccup. Your Smart Advisor is here for you — please try again.'
          ),
          timestamp: tx('الآن', 'Now')
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (user.isAuthenticated) {
      try {
        await apiFetch('/api/ai/history', { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
    setSafetyAlertVisible(false);
    setMessages([
      {
        id: 'msg-reset',
        sender: 'anis',
        text: tx(
          'تم بدء محادثة جديدة مع مسح سجل الجلسة السابقة من حسابك. كيف يمكنني مساندتك الآن؟',
          'Started a fresh conversation and cleared the previous history from your account. How can I help you now?'
        ),
        timestamp: tx('الآن', 'Now')
      }
    ]);
  };

  return (
    <div className={`flex flex-col bg-[#F8F7F3] dark:bg-[#0B1A19] ${isModal ? 'h-[85vh] rounded-3xl overflow-hidden shadow-2xl border border-[#0F5C5A]/20' : 'min-h-[75vh] rounded-3xl border border-[#0F5C5A]/20 p-4 sm:p-6 shadow-sm'}`}>
      {/* Header Bar */}
      <div className="flex items-center justify-between p-4 bg-[#0F5C5A] text-white rounded-2xl shadow-md mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#C89B3C]/60 shadow-inner relative shrink-0">
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('مستشارك الذكي', 'Smart Advisor')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0F5C5A]"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base">{tx('مستشارك الذكي - الإرشاد الأسري', 'Your Smart Family Advisor')}</h3>
              <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-medium">Gemini AI</span>
            </div>
            <p className="text-xs text-emerald-100">
              {user.subscription === 'free' && user.role !== 'admin'
                ? tx(`الباقة المجانية: متبقي ${freeRemaining} من 5 رسائل اليوم`, `Free Plan: ${freeRemaining} of 5 daily messages left`)
                : tx('استشارات أسرية غير محدودة 24/7', 'Unlimited 24/7 Family Counseling')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-white"
            title={audioEnabled ? tx('تعطيل الصوت', 'Mute audio') : tx('تفعيل الصوت', 'Enable audio')}
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-[#C89B3C]" /> : <VolumeX className="w-4 h-4 text-white/60" />}
          </button>

          <button
            onClick={handleReset}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-white"
            title={tx('محادثة جديدة', 'New Chat')}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-white"
            >
              {isAr ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Safety & Boundaries Notice */}
      <div className="mb-3 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
        <span>
          {tx(
            'إرشاد أسري ذكي — لا يغني عن الاستشارة الطبية أو القانونية أو التدخل الطارئ.',
            'Smart family guidance — not a substitute for medical, legal, or emergency intervention.'
          )}
        </span>
        {user.isAuthenticated && (
          <span className="text-emerald-600 font-bold shrink-0">
            {tx('السجل محفوظ بحسابك', 'History Saved')}
          </span>
        )}
      </div>

      {safetyAlertVisible && (
        <div className="mb-3 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-black">{tx('تنبيه أمان فوري:', 'Immediate Safety Alert:')}</p>
            <p>
              {tx(
                'إذا كنت في خطر أو تمر بأزمة حادة، تواصل فوراً مع الطوارئ في بلدك: مصر (النجدة 122 • الصحة النفسية 16328 • الطفل 16000)، السعودية (911 / 999 • الحماية الأسرية 1919 • الدعم النفسي 920033360)، الإمارات (999 • الطفل 116111)، الأردن (911 • حماية الأسرة 110)، الكويت (112)، قطر (999)، المغرب (19 / 112).',
                'If you are in immediate danger or severe crisis, call local emergency services right away: Egypt (122 / Mental Health 16328), Saudi Arabia (911 / Family Protection 1919), UAE (999 / 116111), Jordan (911 / 110), Kuwait (112), Qatar (999), Morocco (19 / 112), or your local emergency number.'
              )}
            </p>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 space-y-4 py-2">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'anis' && (
              <img
                src={MITHAQ_LOGO_SRC}
                alt={tx('مستشارك الذكي', 'Smart Advisor')}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-xl object-cover shrink-0 shadow-sm mt-1 border border-[#C89B3C]/40"
              />
            )}

            <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-[#0F5C5A] text-white rounded-tl-none shadow-sm'
                    : 'bg-white dark:bg-[#122625] text-slate-900 dark:text-slate-100 rounded-tr-none border border-slate-200 dark:border-slate-800 shadow-sm'
                }`}
              >
                {msg.text}
              </div>

              {msg.sender === 'anis' && (
                <div className="space-y-2 text-xs">
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5 p-2 rounded-xl">
                      <FileText className="w-3 h-3 text-[#C89B3C]" />
                      <span className="font-bold">{tx('المصادر المعتمدة:', 'Sources:')}</span>
                      {msg.sources.map((s, idx) => (
                        <span key={idx} className="bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggestedActions.map((act, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(act)}
                          className="px-2.5 py-1 rounded-xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:bg-white/10 dark:text-[#C89B3C] text-[11px] font-semibold hover:bg-[#0F5C5A]/20 transition flex items-center gap-1 border border-[#0F5C5A]/20"
                        >
                          <Sparkles className="w-3 h-3 text-[#C89B3C]" />
                          <span>{act}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <span className={`text-[10px] text-slate-400 block ${msg.sender === 'user' ? (isAr ? 'text-left' : 'text-right') : (isAr ? 'text-right' : 'text-left')}`}>
                {msg.timestamp}
              </span>
            </div>

            {msg.sender === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-[#C89B3C] text-slate-900 font-bold text-xs flex items-center justify-center shrink-0 shadow-sm mt-1">
                {tx('أنت', 'You')}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('مستشارك الذكي', 'Smart Advisor')}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover shrink-0 border border-[#C89B3C]/40"
            />
            <div className="bg-white dark:bg-[#122625] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 bg-[#0F5C5A] rounded-full animate-ping"></span>
              <span>{tx('مستشارك الذكي يفكر ويصيغ المشورة العلمية والأسرية...', 'Smart Advisor is preparing personalized guidance...')}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="p-2 border-t border-slate-200 dark:border-slate-800 overflow-x-auto flex gap-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(qp.text)}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#122625] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 text-xs font-semibold whitespace-nowrap hover:border-[#0F5C5A] hover:text-[#0F5C5A] transition shrink-0"
          >
            💡 {qp.label}
          </button>
        ))}
      </div>

      {/* Attached File Preview Bar */}
      {attachedFile && (
        <div className="mx-2 mb-2 p-2 bg-[#0F5C5A]/10 rounded-xl flex items-center justify-between text-xs text-[#0F5C5A]">
          <div className="flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-[#C89B3C]" />
            <span>{tx('مرفق جاهز للتحليل بواسطة مستشارك الذكي', 'Attachment ready for Smart Advisor analysis')}</span>
          </div>
          <button onClick={() => setAttachedFile(null)} className="text-rose-500 font-bold">{tx('إلغاء', 'Remove')}</button>
        </div>
      )}

      {/* Input Form or Paywall Upgrade Banner */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
        {paywallBlocked && user.subscription === 'free' && user.role !== 'admin' ? (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-[#C89B3C] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <p className="font-black text-slate-900 dark:text-white">
                {tx('انتهت رسائلك المجانية اليومية (5/5)', 'Daily Free Messages Limit Reached (5/5)')}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {tx(
                  `قم بالترقية إلى باقة ميثاق الذهبية (${formatPrice(199)}/شهر) لمحادثات غير محدودة.`,
                  `Upgrade to Mithaq Gold (${formatPrice(199)}/mo) for unlimited messages.`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onUpgradeClick?.();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#0F5C5A] text-white font-black text-xs whitespace-nowrap hover:bg-[#157A77] transition"
            >
              {tx('ترقية الباقة الآن', 'Upgrade Plan')}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setAttachedFile(tx('صورة / وثيقة استشارية', 'Document'))}
              className="p-3 rounded-2xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-[#0F5C5A] transition"
              title={tx('إرفاق صورة أو وثيقة', 'Attach file')}
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tx('اكتب استفسارك للبحث والتحليل مع مستشارك الذكي...', 'Type your question for Your Smart Advisor...')}
              className="flex-1 bg-white dark:bg-[#122625] text-slate-900 dark:text-white px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-[#0F5C5A] text-xs sm:text-sm font-medium"
            />

            <button
              type="submit"
              disabled={loading || (!input.trim() && !attachedFile)}
              className="p-3.5 rounded-2xl bg-[#0F5C5A] text-white disabled:opacity-50 hover:bg-[#157A77] transition shadow-md flex items-center justify-center"
            >
              <Send className={`w-4 h-4 text-[#C89B3C] ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
