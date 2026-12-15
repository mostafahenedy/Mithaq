import React, { useState, useEffect } from 'react';
import {
  Heart,
  Users,
  Brain,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Send,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Smile,
  Home
} from 'lucide-react';
import { User, Consultant } from '../types';
import { MOCK_CONSULTANTS } from '../data/platformCatalog';
import { MITHAQ_LOGO_SRC } from './BrandLogo';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../utils/authToken';
import { AdSlot } from './AdSlot';
import { MithaqIntroReel } from './MithaqIntroReel';
import { mapSituationToAdvisorModel, getAdvisorModelById } from '../data/aiModels';

interface CompanionJourneyProps {
  user: User;
  onNavigateToConsultants?: (specialtyFilter?: string) => void;
  onOpenEmergency?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

type JourneyStep = 'welcome' | 'situation' | 'chat';

export function CompanionJourney({
  user,
  onNavigateToConsultants,
  onOpenEmergency,
  onNavigateToDashboard,
  onNavigateToTab
}: CompanionJourneyProps) {
  const { lang, isAr, tx } = useLanguage();
  const [step, setStep] = useState<JourneyStep>('welcome');
  const [stepHistory, setStepHistory] = useState<JourneyStep[]>([]);
  const [selectedSituation, setSelectedSituation] = useState<string>('');
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigateStep = (next: JourneyStep) => {
    setStepHistory((prev) => [...prev, step]);
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBackStep = () => {
    if (stepHistory.length > 0) {
      const prev = stepHistory[stepHistory.length - 1];
      setStepHistory((h) => h.slice(0, -1));
      setStep(prev);
    } else {
      setStep('welcome');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHomeStep = () => {
    setStepHistory([]);
    setStep('welcome');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
          title: 'أواجه مشكلة عاطفية مع زوجي/ة',
          subtitle: 'الفتور، صعوبة الحوار، إدارة الخلافات، وتجديد المودة الزوجية',
          icon: Heart,
          suggestions: [
            'زوجتي لم تعد تتحدث معي ونعيش في صمت',
            'أريد إنقاذ زواجي وتجاوز الخلافات التراكمية',
            'كيف ندير النقاش اليومي دون عصبية أو جرح مشاعر؟'
          ]
        },
        {
          id: 'parenting',
          title: 'أواجه مشكلة في تربية الأبناء',
          subtitle: 'عناد الأطفال، سلوكيات المراهقين، وتنظيم وقت الشاشات',
          icon: Users,
          suggestions: [
            'ابني كثير الغضب والعناد ولا يستمع لي',
            'كيف أتعامل مع ابني المراهق والعزلة؟',
            'طرق بناء ميثاق استخدام الأجهزة الإلكترونية'
          ]
        },
        {
          id: 'mental',
          title: 'ضغط الحياة والأسرة',
          subtitle: 'الضغوط النفسية، أعباء المعيشة، الاحتراق الأسري، وتدخلات المحيط',
          icon: Brain,
          suggestions: [
            'أشعر بالإنهاك النفسي من ضغوط الحياة ومسؤوليات الأسرة',
            'كيف نوازن بين أعباء العمل والهدوء داخل البيت؟',
            'تمارين استعادة السكينة والتوازن العاطفي'
          ]
        }
      ]
    : [
        {
          id: 'marriage',
          title: 'Emotional Challenge with My Spouse',
          subtitle: 'Emotional distance, difficult talks, conflict resolution, and renewing affection',
          icon: Heart,
          suggestions: [
            'We stopped talking calmly and live in silence',
            'How do we heal accumulated marital conflicts?',
            'How to discuss daily concerns without hurting feelings?'
          ]
        },
        {
          id: 'parenting',
          title: 'Parenting & Child Upbringing Challenge',
          subtitle: 'Child stubbornness, teen behavior, and screen-time balance',
          icon: Users,
          suggestions: [
            'My child gets angry quickly and won’t listen',
            'How to reconnect with a withdrawn teenager?',
            'Building a healthy family screen-time agreement'
          ]
        },
        {
          id: 'mental',
          title: 'Life & Family Pressure',
          subtitle: 'Emotional stress, household load, burnout, and restoring calm at home',
          icon: Brain,
          suggestions: [
            'I feel burned out from daily life and family responsibilities',
            'How to protect family peace under daily financial and work pressure?',
            'Practical exercises to restore calm and balance'
          ]
        }
      ];

  const activeSituationObj = situations.find(s => s.id === selectedSituation) || situations[0];
  const activeAdvisorModelId = mapSituationToAdvisorModel(activeSituationObj.id);
  const activeAdvisorMeta = getAdvisorModelById(activeAdvisorModelId);

  const handleSelectSituation = (id: string) => {
    setSelectedSituation(id);
    const chosen = situations.find(s => s.id === id);
    const chosenModel = getAdvisorModelById(mapSituationToAdvisorModel(id));
    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    if (chosen) {
      setMessages([
        {
          sender: 'anis',
          text: tx(
            `أهلاً بك في مساحتك الآمنة والسرية مع «${chosenModel.titleAr}» بخصوص (${chosen.title}). كل ما تكتبه هنا محاط بالخصوصية التامة ولا يطلع عليه أي طرف خارجي.\n\nتحدّث معي بأريحية تامة كما تتحدث مع أخصائي يستمع لك بقلب مفتوح؛ ما الذي يشغل بالك في هذا الموضوع الآن؟`,
            `Welcome to your private, confidential space with "${chosenModel.titleEn}" regarding (${chosen.title}). Everything shared here remains strictly private.\n\nFeel free to speak openly as you would with an attentive specialist; what is weighing most on you right now?`
          ),
          time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
    navigateStep('chat');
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
          advisorModel: activeAdvisorModelId,
          messages: updatedMessages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text
          })),
          category: activeSituationObj.title,
          userContext: {
            userName: user.name,
            selectedTopic: activeSituationObj.title,
            advisorModel: activeAdvisorModelId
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
    const scrollToServices = () => {
      const el = document.getElementById('public-services-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        setStep('situation');
      }
    };

    return (
      <div className="space-y-10 pb-8 relative overflow-hidden">
        {/* Top Welcome Hero */}
        <div className="flex flex-col items-center justify-center text-center px-4 pt-6 pb-4 relative">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#0F5C5A]/10 dark:bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-2xl space-y-6 relative z-10">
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

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                {tx('ابدأ أول خطوة نحو أسرة أكثر استقرارًا', 'Take the First Step Toward a Calmer Family')}
              </h1>
              <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-xl mx-auto">
                {tx('مستشارك الذكي يساعدك على فهم المشكلة ويوجهك للحل المناسب.', 'Your Smart Advisor helps you unpack challenges and guides you to practical solutions.')}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={scrollToServices}
                className="px-10 py-4 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-lg sm:text-xl shadow-2xl hover:scale-105 transition duration-300 flex items-center justify-center gap-3 mx-auto group ring-4 ring-[#C89B3C]/20"
              >
                <span>{tx('ابدأ الآن', 'Start Now')}</span>
                {isAr ? (
                  <ArrowLeft className="w-6 h-6 group-hover:-translate-x-1 transition" />
                ) : (
                  <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition" />
                )}
              </button>
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-slate-500 dark:text-slate-400 font-bold">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{tx('سرية تامة للأعضاء واتصال مشفر لا يُشارك مع أي معلن', 'Strictly Confidential • Never Shared with Advertisers')}</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C89B3C]" />
                <span>{tx('4 موديلات متخصصة وخبراء معتمدون', '4 Specialized Advisors & Certified Experts')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Prominent 3 Core Services + Joyful Love Languages Card DIRECTLY under "Start Now" */}
        <section id="public-services-section" className="max-w-5xl mx-auto space-y-6 px-4 scroll-mt-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {situations.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSituation(item.id)}
                  className={`p-6 rounded-3xl bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] border-2 transition-all duration-300 ${isAr ? 'text-right' : 'text-left'} flex flex-col justify-between space-y-5 hover:shadow-[0_14px_34px_rgba(200,155,60,0.22)] hover:-translate-y-1 group relative overflow-hidden ${
                    selectedSituation === item.id
                      ? 'border-[#F5D06B] ring-2 ring-[#F5D06B]/40 shadow-xl'
                      : 'border-[#C89B3C]/50 hover:border-[#F5D06B]'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-[#C89B3C]/20 border border-[#F5D06B]/60 text-[#F5D06B] flex items-center justify-center font-bold shadow-md">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-[#0F5C5A] border border-[#C89B3C]/50 text-[#F5D06B]">
                        {isAr ? getAdvisorModelById(mapSituationToAdvisorModel(item.id)).shortAr : getAdvisorModelById(mapSituationToAdvisorModel(item.id)).shortEn}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-[#F5D06B] group-hover:text-amber-200 leading-snug tracking-tight transition drop-shadow-[0_1px_8px_rgba(245,208,107,0.3)]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/95 font-medium leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs sm:text-sm font-black text-[#F5D06B]">
                    <span>{tx('استشارة مجانية مع الموديل المتخصص', 'Free Session with AI Specialist')}</span>
                    {isAr ? <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition" /> : <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Distinct, Joyful & Playful Five Love Languages Spotlight Card */}
          <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 text-white shadow-[0_18px_42px_rgba(244,63,94,0.28)] border-2 border-amber-200/80 relative overflow-hidden">
            <div className="absolute -top-10 -left-10 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-52 h-52 rounded-full bg-amber-300/25 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className={`space-y-2.5 flex-1 ${isAr ? 'text-right' : 'text-left'}`}>
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-black text-amber-100">
                  <Smile className="w-4 h-4 text-amber-200" />
                  <span>{tx('استراحة مبهجة ولطيفة • بدون أي رسميات 😊', 'Joyful & Playful Break • Zero Pressure 😊')}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black text-amber-100 tracking-tight flex items-center gap-2 drop-shadow-sm">
                  <span>{tx('اختبارات الحب الخمس 💖', 'The Five Love Languages Quiz 💖')}</span>
                </h3>

                <p className="text-sm sm:text-base text-white/95 font-bold leading-relaxed max-w-2xl">
                  {tx(
                    'هل مفتاح قلب شريكك كلمة حلوة، أم كوب شاي ساخن وقت الزعل، أم مفاجأة طريفة تغسل تعب اليوم؟ 😉 اكتشف شفرة المودة بينكما في دقيقتين بأسلوب مبهج وطريف!',
                    'Is the key to your partner’s heart sweet words, a surprise cup of tea, or helping with chores before being asked? 😉 Discover your love code in 2 fun minutes!'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => (onNavigateToTab ? onNavigateToTab('tests') : handleSelectSituation('marriage'))}
                className="px-7 py-4 rounded-2xl bg-white hover:bg-amber-50 text-rose-600 font-black text-sm sm:text-base shadow-xl hover:scale-105 transition flex items-center gap-2.5 shrink-0 ring-4 ring-white/30"
              >
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>{tx('ابدأ الاختبار المبهج الآن!', 'Play the Fun Quiz Now!')}</span>
                {isAr ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </section>

        {/* 48-Second Audio-Visual Intro Reel + Live Available Services Directory */}
        <MithaqIntroReel
          onStartAction={scrollToServices}
          onNavigateToTab={onNavigateToTab}
        />

        {/* Ethical Ad / Sponsorship Slot cleanly below Intro Reel */}
        <div className="max-w-4xl mx-auto px-4">
          <AdSlot variant="banner" />
        </div>
      </div>
    );
  }

  if (step === 'situation') {
    return (
      <div className="max-w-5xl mx-auto space-y-6 py-4 px-4">
        {/* Step Back & Main Interface Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white dark:bg-[#122625] border border-[#0F5C5A]/20 dark:border-[#C89B3C]/30 shadow-sm">
          <button
            type="button"
            onClick={goBackStep}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs flex items-center gap-2 transition"
          >
            {isAr ? <ArrowRight className="w-4 h-4 text-[#0F5C5A] dark:text-[#F5D06B]" /> : <ArrowLeft className="w-4 h-4 text-[#0F5C5A] dark:text-[#F5D06B]" />}
            <span>{tx('العودة للخطوة السابقة', 'Back to Previous Step')}</span>
          </button>

          <button
            type="button"
            onClick={goHomeStep}
            className="px-4 py-2 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-[#F5D06B] font-black text-xs flex items-center gap-2 shadow-sm transition border border-[#C89B3C]/40"
          >
            <Home className="w-4 h-4" />
            <span>{tx('الرجوع للواجهة الرئيسية', 'Back to Main Home')}</span>
          </button>
        </div>

        <div className="text-center space-y-3">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            {tx('اختر الموضوع الذي يهمك اليوم', 'Choose What Matters Most Today')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tx('اختر الحالة التي تود مناقشتها، وسيبدأ مستشارك الذكي معك حواراً هادئاً ومخصصاً.', 'Select a focus area and Your Smart Advisor will tailor a calm, supportive session for you.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {situations.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectSituation(item.id)}
                className={`p-6 rounded-3xl bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] border-2 transition-all duration-300 ${isAr ? 'text-right' : 'text-left'} flex flex-col justify-between space-y-5 hover:shadow-[0_14px_34px_rgba(200,155,60,0.22)] hover:-translate-y-1 group relative overflow-hidden ${
                  selectedSituation === item.id
                    ? 'border-[#F5D06B] ring-2 ring-[#F5D06B]/40 shadow-xl'
                    : 'border-[#C89B3C]/50 hover:border-[#F5D06B]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-[#C89B3C]/20 border border-[#F5D06B]/60 text-[#F5D06B] flex items-center justify-center font-bold shadow-md">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-[#0F5C5A] border border-[#C89B3C]/50 text-[#F5D06B]">
                      {isAr ? getAdvisorModelById(mapSituationToAdvisorModel(item.id)).shortAr : getAdvisorModelById(mapSituationToAdvisorModel(item.id)).shortEn}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#F5D06B] group-hover:text-amber-200 leading-snug tracking-tight transition drop-shadow-[0_1px_8px_rgba(245,208,107,0.3)]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/95 font-medium leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs sm:text-sm font-black text-[#F5D06B]">
                  <span>{tx('متابعة مع مستشارك الذكي', 'Continue with Smart Advisor')}</span>
                  {isAr ? <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition" /> : <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Distinct Joyful Five Love Languages Card */}
        <div className="rounded-3xl p-6 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 text-white shadow-xl border-2 border-amber-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className={`space-y-1 ${isAr ? 'text-right' : 'text-left'}`}>
            <h3 className="text-xl font-black text-amber-100">
              {tx('اختبارات الحب الخمس 💖 (استراحة مبهجة وطريفة)', 'The Five Love Languages Quiz 💖 (Fun Break)')}
            </h3>
            <p className="text-xs sm:text-sm text-white/95 font-bold">
              {tx(
                'هل كوب الشاي وقت الزعل أهم من باقة الورد؟ 😉 اكتشف لغة الحب الحقيقية بينكما في دقيقتين!',
                'Discover whether tea during stress beats flowers 😉 Take the fun 2-minute love quiz!'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => (onNavigateToTab ? onNavigateToTab('tests') : handleSelectSituation('marriage'))}
            className="px-6 py-3 rounded-2xl bg-white hover:bg-amber-50 text-rose-600 font-black text-xs sm:text-sm shadow-lg shrink-0"
          >
            {tx('ابدأ الاختبار المبهج!', 'Take Fun Quiz!')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      {/* Step Back & Main Interface Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white dark:bg-[#122625] border border-[#0F5C5A]/20 dark:border-[#C89B3C]/30 shadow-sm">
        <button
          type="button"
          onClick={goBackStep}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs flex items-center gap-2 transition"
        >
          {isAr ? <ArrowRight className="w-4 h-4 text-[#0F5C5A] dark:text-[#F5D06B]" /> : <ArrowLeft className="w-4 h-4 text-[#0F5C5A] dark:text-[#F5D06B]" />}
          <span>{tx('العودة للخطوة السابقة', 'Back to Previous Step')}</span>
        </button>

        <button
          type="button"
          onClick={goHomeStep}
          className="px-4 py-2 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-[#F5D06B] font-black text-xs flex items-center gap-2 shadow-sm transition border border-[#C89B3C]/40"
        >
          <Home className="w-4 h-4" />
          <span>{tx('الرجوع للواجهة الرئيسية', 'Back to Main Home')}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm">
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
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {isAr ? activeAdvisorMeta.titleAr : activeAdvisorMeta.titleEn}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                {tx('مجاني • متصل الآن', 'Free • Online')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tx('المجال المختار:', 'Focus:')}{' '}
              <strong className="text-[#0F5C5A] dark:text-[#C89B3C]">{activeSituationObj.title}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateStep('situation')}
          className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition shrink-0 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{tx('تغيير التخصص', 'Change Topic')}</span>
        </button>
      </div>

      <div className="px-4 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 font-extrabold text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {tx(
              'جلسة محاطة بالخصوصية والسرية التامة: محادثاتك لا تظهر لأي طرف ثالث ولا للمعلنين.',
              'Strictly Confidential Session: Your conversation is private and never exposed to third parties or advertisers.'
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(isAr ? activeAdvisorMeta.knowledgePillarsAr : activeAdvisorMeta.knowledgePillarsEn).map((pillar, idx) => (
            <span key={idx} className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#122625] border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
              {pillar}
            </span>
          ))}
        </div>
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
