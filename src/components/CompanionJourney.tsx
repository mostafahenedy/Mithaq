import React, { useState, useEffect } from 'react';
import {
  Heart,
  Users,
  Brain,
  Home,
  UserCheck,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Send,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { User, Consultant } from '../types';
import { MOCK_CONSULTANTS } from '../data/mockData';
import { MITHAQ_LOGO_SRC } from './BrandLogo';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../utils/authToken';

interface CompanionJourneyProps {
  user: User;
  onNavigateToConsultants?: (specialtyFilter?: string) => void;
  onOpenEmergency?: () => void;
  onNavigateToDashboard?: () => void;
}

type JourneyStep = 'welcome' | 'situation' | 'chat';

export function CompanionJourney({
  user,
  onNavigateToConsultants,
  onOpenEmergency,
  onNavigateToDashboard
}: CompanionJourneyProps) {
  const { lang, isAr, tx } = useLanguage();
  const [step, setStep] = useState<JourneyStep>('welcome');
  const [selectedSituation, setSelectedSituation] = useState<string>('');
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const initialMsgText = tx(
    'أهلاً بك في ميثاق. أنا "مستشارك الذكي" للشؤون الأسرية والتربوية. أنا هنا للإنصات إليك بكل سرية ومساعدتك على فهم أسباب المشكلة وتحديد الخطوات العملية المناسبة لاستقرار أسرتك.',
    'Welcome to Mithaq. I am Your Smart Advisor for family and parenting support. I am here to listen confidentially and help you turn challenges into practical steps toward family stability.'
  );

  const [messages, setMessages] = useState<{ sender: 'user' | 'anis'; text: string; time: string; suggestedConsultant?: Consultant }[]>([
    { sender: 'anis', text: initialMsgText, time: tx('الآن', 'Now') }
  ]);

  useEffect(() => {
    setMessages(prev => (prev.length === 1 && step === 'welcome' ? [{ sender: 'anis', text: initialMsgText, time: tx('الآن', 'Now') }] : prev));
  }, [lang]);

  const situations = isAr
    ? [
        {
          id: 'marriage',
          title: 'أواجه مشكلة زوجية',
          subtitle: 'الفتور، صعوبة الحوار، إدارة الخلافات، والميثاق الزوجي',
          icon: Heart,
          color: 'from-amber-500/20 to-rose-500/10 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800',
          suggestions: [
            'زوجتي لم تعد تتحدث معي ونعيش في صمت',
            'أريد إنقاذ زواجي وتجاوز الخلافات التراكمية',
            'كيف ندير النقاش المالي دون صراخ؟'
          ]
        },
        {
          id: 'parenting',
          title: 'أحتاج مساعدة في تربية الأبناء',
          subtitle: 'عناد الأطفال، سلوكيات المراهقين، وإدمان الأجهزة',
          icon: Users,
          color: 'from-emerald-500/20 to-teal-500/10 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
          suggestions: [
            'ابني كثير الغضب والعناد ولا يستمع لي',
            'كيف أتعامل مع ابني المراهق والعزلة؟',
            'طرق بناء ميثاق استخدام الأجهزة الإلكترونية'
          ]
        },
        {
          id: 'mental',
          title: 'أعاني من ضغوط نفسية',
          subtitle: 'القلق الأسري، الاحتراق النفسي، والشعور بالوحدة',
          icon: Brain,
          color: 'from-blue-500/20 to-cyan-500/10 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800',
          suggestions: [
            'أشعر بالوحدة والإنهاك النفسي من مسؤوليات الأسرة',
            'كيف أتعامل مع نوبات القلق عند اتخاذ قرارات مصيرية؟',
            'تمارين استعادة الهدوء والتوازن العاطفي'
          ]
        },
        {
          id: 'family',
          title: 'أريد استشارة أسرية',
          subtitle: 'توازن الأسرة، تدخل الأقارب، والاستقرار الشامل',
          icon: Home,
          color: 'from-purple-500/20 to-indigo-500/10 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800',
          suggestions: [
            'كيف نحمي أسرتنا من التدخلات الخارجية؟',
            'أثر ضغوط المعيشة على التفاهم الأسري',
            'إصلاح العلاقة بين أفراد العائلة'
          ]
        },
        {
          id: 'expert',
          title: 'أبحث عن مستشار',
          subtitle: 'توجيه مباشر لأفضل نخبة الاستشاريين المعتمدين',
          icon: UserCheck,
          color: 'from-teal-500/20 to-emerald-500/10 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-800',
          suggestions: [
            'أريد حجز استشارة زوجية مع أخصائية معتمدة',
            'أبحث عن خبير تربوي لمتابعة سلوك طفلي',
            'كيف أختار المستشار الأنسب لحالتي؟'
          ]
        },
        {
          id: 'all',
          title: 'كل ما سبق',
          subtitle: 'ترميم شامل وتطوير كامل لجودة الحياة الأسرية',
          icon: Sparkles,
          color: 'from-yellow-500/20 to-amber-500/10 text-amber-900 dark:text-amber-100 border-amber-300 dark:border-amber-700',
          suggestions: [
            'كيف أبدأ خطة تطوير شاملة لأسرتي اليوم؟',
            'أشعر بالتشتت في عدة ملفات زوجية وتربوية',
            'أين أجد الخطوة الأولى للسكينة والتفاهم؟'
          ]
        }
      ]
    : [
        {
          id: 'marriage',
          title: 'Marital Challenge',
          subtitle: 'Emotional distance, difficult talks, conflict resolution, and marital harmony',
          icon: Heart,
          color: 'from-amber-500/20 to-rose-500/10 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800',
          suggestions: [
            'We stopped talking calmly and live in silence',
            'How do we heal accumulated marital conflicts?',
            'How to discuss family finances without shouting?'
          ]
        },
        {
          id: 'parenting',
          title: 'Parenting Support',
          subtitle: 'Child stubbornness, teen behavior, and screen-time balance',
          icon: Users,
          color: 'from-emerald-500/20 to-teal-500/10 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
          suggestions: [
            'My child gets angry quickly and won’t listen',
            'How to reconnect with a withdrawn teenager?',
            'Building a healthy family screen-time agreement'
          ]
        },
        {
          id: 'mental',
          title: 'Emotional Stress & Burnout',
          subtitle: 'Family anxiety, emotional fatigue, and feeling overwhelmed',
          icon: Brain,
          color: 'from-blue-500/20 to-cyan-500/10 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800',
          suggestions: [
            'I feel burned out from daily family responsibilities',
            'How to manage anxiety before major family decisions?',
            'Practical exercises to restore calm and balance'
          ]
        },
        {
          id: 'family',
          title: 'Extended Family Balance',
          subtitle: 'Healthy boundaries, extended family dynamics, and stability',
          icon: Home,
          color: 'from-purple-500/20 to-indigo-500/10 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800',
          suggestions: [
            'Setting respectful boundaries with extended family',
            'Managing financial stress together as partners',
            'Rebuilding warmth across household members'
          ]
        },
        {
          id: 'expert',
          title: 'Find a Certified Consultant',
          subtitle: 'Direct match to vetted marital & parenting specialists',
          icon: UserCheck,
          color: 'from-teal-500/20 to-emerald-500/10 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-800',
          suggestions: [
            'I want to book a couples session with a certified specialist',
            'Looking for a child behavioral specialist',
            'How do I pick the best specialist for my situation?'
          ]
        },
        {
          id: 'all',
          title: 'All of the Above',
          subtitle: 'Comprehensive guidance to restore overall family peace',
          icon: Sparkles,
          color: 'from-yellow-500/20 to-amber-500/10 text-amber-900 dark:text-amber-100 border-amber-300 dark:border-amber-700',
          suggestions: [
            'Where should I start a full family reset today?',
            'I feel overwhelmed juggling marriage and parenting issues',
            'What is the first calm step to take today?'
          ]
        }
      ];

  const activeSituationObj = situations.find(s => s.id === selectedSituation) || situations[0];

  const handleSelectSituation = (id: string) => {
    setSelectedSituation(id);
    const chosen = situations.find(s => s.id === id);
    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    if (chosen) {
      setMessages([
        {
          sender: 'anis',
          text: tx(
            `مرحباً بك. يسعدني مرافقتك اليوم بخصوص (${chosen.title}). أخبرني أكثر عما يشغل بالك، أو اختر إحدى البدايات المقترحة بالأسفل لنتحدث عنها سوية.`,
            `Welcome. I’m glad to support you today regarding (${chosen.title}). Share what is on your mind, or pick one of the starter prompts below.`
          ),
          time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
    setStep('chat');
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || chatInput;
    if (!query.trim() || isLoading) return;

    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    const timeNow = new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

    const updatedMessages = [
      ...messages,
      { sender: 'user' as const, text: query, time: timeNow }
    ];
    setMessages(updatedMessages);
    setChatInput('');
    setIsLoading(true);

    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          messages: updatedMessages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text
          })),
          category: activeSituationObj.title,
          userContext: {
            userName: user.name,
            selectedTopic: activeSituationObj.title
          }
        })
      });

      const data = await res.json();
      const replyText =
        data.reply ||
        tx(
          'أنا مستشارك الذكي. استمعت إليك جيداً، وأؤكد لك أن أول خطوة في التغيير هي الرغبة في التفاهم. دعنا نضع خطة عمل هادئة.',
          'I hear you clearly. Taking this step toward calm dialogue is already meaningful progress. Let us build one practical step forward.'
        );

      let recommended: Consultant | undefined = undefined;
      if (
        query.includes('مستشار') ||
        query.includes('حجز') ||
        query.toLowerCase().includes('consultant') ||
        query.toLowerCase().includes('book') ||
        updatedMessages.length >= 3
      ) {
        recommended = MOCK_CONSULTANTS[0];
      }

      setMessages(prev => [
        ...prev,
        {
          sender: 'anis',
          text: replyText,
          time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
          suggestedConsultant: recommended
        }
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          sender: 'anis',
          text: tx(
            'شكراً لمشاركتي هذا الفكر. مستشارك الذكي معك خطوة بخطوة، وأرى أن الحوار الهادئ والإنصات هما مفتاح الحل الأول.',
            'Thank you for sharing openly. Calm listening and structured dialogue are always the strongest first step.'
          ),
          time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
          suggestedConsultant: MOCK_CONSULTANTS[0]
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'welcome') {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4 py-12 relative overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#0F5C5A]/10 dark:bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-2xl space-y-8 relative z-10">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('مستشارك الذكي', 'Smart Advisor')}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover ring-1 ring-[#C89B3C]"
            />
            <span>{tx('مرافقتك الأسرية مع «مستشارك الذكي»', 'Smart Family Guidance with Mithaq Advisor')}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
              {tx('ابدأ أول خطوة نحو أسرة أكثر استقرارًا', 'Take the First Step Toward a Calmer Family')}
            </h1>
            <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-xl mx-auto">
              {tx('مستشارك الذكي يساعدك على فهم المشكلة ويوجهك للحل المناسب.', 'Your Smart Advisor helps you unpack challenges and guides you to practical solutions.')}
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={() => setStep('situation')}
              className="px-10 py-5 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-lg sm:text-xl shadow-2xl hover:scale-105 transition duration-300 flex items-center justify-center gap-3 mx-auto group ring-4 ring-[#C89B3C]/20"
            >
              <span>{tx('ابدأ الآن', 'Start Now')}</span>
              {isAr ? (
                <ArrowLeft className="w-6 h-6 group-hover:-translate-x-1 transition" />
              ) : (
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition" />
              )}
            </button>
          </div>

          <div className="pt-8 flex items-center justify-center gap-6 text-xs text-slate-400 dark:text-slate-500 font-bold">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{tx('خصوصية محفوظة واتصال مشفر HTTPS', 'Private & Encrypted')}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('خبراء معتمدون', 'Certified Specialists')}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'situation') {
    return (
      <div className="max-w-4xl mx-auto space-y-8 py-6 px-4">
        <div className="text-center space-y-3">
          <button
            onClick={() => setStep('welcome')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tx('العودة للرئيسية', 'Back')}</span>
          </button>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            {tx('ما هي الاستشارة أو الملف الذي يهمك اليوم؟', 'What would you like support with today?')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tx('اختر الحالة التي تود مناقشتها، وسيبدأ مستشارك الذكي معك حواراً هادئاً ومخصصاً.', 'Select a focus area and Your Smart Advisor will tailor a calm, supportive session for you.')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {situations.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectSituation(item.id)}
                className={`p-6 rounded-3xl bg-white dark:bg-[#122625] border-2 transition-all duration-300 ${isAr ? 'text-right' : 'text-left'} flex flex-col justify-between space-y-4 hover:shadow-xl hover:-translate-y-1 group relative overflow-hidden ${
                  selectedSituation === item.id
                    ? 'border-[#0F5C5A] dark:border-[#C89B3C] ring-2 ring-[#0F5C5A]/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#0F5C5A]/50'
                }`}
              >
                <div className="space-y-3">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center font-bold border shadow-sm`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-[#0F5C5A] dark:group-hover:text-[#C89B3C] transition">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                  <span>{tx('متابعة مع مستشارك الذكي', 'Continue with Smart Advisor')}</span>
                  {isAr ? <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition" /> : <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      <div className="flex items-center justify-between p-4 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#C89B3C]/40 shadow-md shrink-0">
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('مستشارك الذكي', 'Smart Advisor')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-base text-slate-900 dark:text-white">{tx('مستشارك الذكي - الإرشاد الأسري', 'Your Smart Family Advisor')}</h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                {tx('متصل الآن', 'Online')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tx('المجال المختار:', 'Focus:')}{' '}
              <strong className="text-[#0F5C5A] dark:text-[#C89B3C]">{activeSituationObj.title}</strong>
            </p>
          </div>
        </div>

        <button
          onClick={() => setStep('situation')}
          className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition"
        >
          {tx('تغيير الحالة', 'Change Topic')}
        </button>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-400 block px-1">{tx('مقترحات حوار سريعة مع مستشارك الذكي:', 'Quick Starter Prompts:')}</span>
        <div className="flex flex-wrap gap-2">
          {activeSituationObj.suggestions.map((sug, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(sug)}
              className={`px-3.5 py-2 rounded-2xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 hover:border-[#0F5C5A] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#0F5C5A] dark:hover:text-[#C89B3C] transition shadow-sm ${isAr ? 'text-right' : 'text-left'}`}
            >
              "{sug}"
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#122625] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-6 min-h-[380px] max-h-[500px] overflow-y-auto space-y-4">
        {messages.map((m, index) => (
          <div
            key={index}
            className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} space-y-1.5`}
          >
            <div className="flex items-center gap-2 px-1">
              <span className="text-[10px] font-bold text-slate-400">{m.time}</span>
              <span className="text-xs font-black text-slate-600 dark:text-slate-300">
                {m.sender === 'user' ? user.name : tx('مستشارك الذكي', 'Smart Advisor')}
              </span>
            </div>

            <div
              className={`p-4 rounded-2xl max-w-[88%] sm:max-w-[80%] text-sm leading-relaxed shadow-sm ${
                m.sender === 'user'
                  ? 'bg-[#0F5C5A] text-white rounded-tl-none font-medium'
                  : 'bg-[#F8F7F3] dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-tr-none'
              }`}
            >
              {m.text}

              {m.suggestedConsultant && (
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                      {tx('توصية مستشارك الذكي: حجز جلسة مع مستشار معتمد', 'Smart Advisor Suggestion: Book a Certified Specialist')}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {tx('موصى به', 'Recommended')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={m.suggestedConsultant.avatar}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-[#C89B3C]"
                    />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">{m.suggestedConsultant.name}</h4>
                      <p className="text-[10px] text-slate-500">{m.suggestedConsultant.title}</p>
                    </div>
                  </div>
                  <div className="pt-1 flex gap-2">
                    <button
                      onClick={() => onNavigateToConsultants && onNavigateToConsultants('marriage')}
                      className="w-full py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold hover:bg-[#157A77] transition"
                    >
                      {tx('حجز الموعد الآن', 'Book Appointment')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 w-fit">
            <span className="w-2 h-2 rounded-full bg-[#0F5C5A] animate-ping"></span>
            <span>{tx('مستشارك الذكي يفكر ويصيغ التوجيه المناسب...', 'Smart Advisor is thinking...')}</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 bg-white dark:bg-[#122625] p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder={tx('اكتب رسالتك لمستشارك الذكي بكل سرية...', 'Write privately to Your Smart Advisor...')}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none placeholder-slate-400"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={!chatInput.trim() || isLoading}
          className="px-5 py-2.5 rounded-xl bg-[#0F5C5A] text-white font-bold text-xs hover:bg-[#157A77] transition disabled:opacity-50 flex items-center gap-1.5"
        >
          <span>{tx('إرسال', 'Send')}</span>
          <Send className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="pt-2 flex justify-between items-center text-xs text-slate-500">
        <button
          onClick={onNavigateToDashboard}
          className="font-bold text-[#0F5C5A] dark:text-[#C89B3C] hover:underline"
        >
          {tx('← الانتقال للوحة تحكم الأسرة', 'Go to Family Dashboard →')}
        </button>
        <button
          onClick={onOpenEmergency}
          className="font-bold text-rose-600 hover:underline flex items-center gap-1"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{tx('حالة طوارئ عاجلة؟ انقر هنا', 'Need urgent help? Click here')}</span>
        </button>
      </div>
    </div>
  );
}
