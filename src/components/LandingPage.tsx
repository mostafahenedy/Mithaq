import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  HeartHandshake,
  PhoneCall,
  Lock,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Star
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { MithaqIntroReel } from './MithaqIntroReel';

interface LandingPageProps {
  onStartApp: () => void;
  onNavigateToTab?: (tabId: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartApp, onNavigateToTab }) => {
  const { isAr, tx } = useLanguage();

  return (
    <div className="space-y-16 pb-12">

      {/* Hero Section */}
      <section className="text-center space-y-6 pt-8 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] border border-[#0F5C5A]/20 px-4 py-1.5 rounded-full text-xs font-black">
          <Sparkles className="w-4 h-4 text-[#C89B3C]" />
          <span>{tx('المنصة العربية الأولى للتفاهم والاستقرار الأسري', 'The Premier Platform for Family Harmony & Stability')}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
          {tx('ميثاق... حيث يبدأ ', 'Mithaq... Where ')}
          <span className="text-[#0F5C5A] dark:text-[#C89B3C]">
            {tx('التفاهم والسكينة', 'Understanding & Serenity Begin')}
          </span>
        </h1>

        <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto font-medium">
          {tx(
            'استشارات أسرية وزوجية، سجل زمني لتطور علاقات الأسرة، ودعم إرشادي ذكي على مدار الساعة بخصوصية محفوظة.',
            'Family and marital counseling, a living timeline of family relationship growth, and 24/7 smart guidance with protected privacy.'
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={onStartApp}
            className="px-8 py-4 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-sm sm:text-base hover:bg-[#157A77] transition shadow-xl flex items-center gap-2 transform hover:-translate-y-0.5"
          >
            <span>{tx('دخول المنصة وتجربة التطبيق', 'Enter Platform & Try the App')}</span>
            {isAr ? (
              <ArrowLeft className="w-5 h-5 text-[#C89B3C]" />
            ) : (
              <ArrowRight className="w-5 h-5 text-[#C89B3C]" />
            )}
          </button>
        </div>

        {/* Security & Trust Badges */}
        <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-bold">
          <div className="flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#0F5C5A]" />
            <span>{tx('اتصال مشفر HTTPS وإمكانية حذف بياناتك بالكامل', 'Encrypted HTTPS & full data deletion control')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F5C5A]" />
            <span>{tx('مستشارون معتمدون وموثقون', 'Certified & verified specialists')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{tx('توجيه أسري وتربوي مبني على الخبرة والخصوصية', 'Evidence-informed family & parenting guidance')}</span>
          </div>
        </div>
      </section>

      {/* Audio-Visual Intro Reel + Services Directory */}
      <MithaqIntroReel
        onStartAction={onStartApp}
        onNavigateToTab={(tabId) => (onNavigateToTab ? onNavigateToTab(tabId) : onStartApp())}
      />

      {/* Main Core Features Grid */}
      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {tx('منظومة ميثاق الشاملة للأسرة', 'Mithaq Comprehensive Family Ecosystem')}
          </h2>
          <p className="text-xs text-slate-500">
            {tx('حلول متطورة تجمع بين الخبرة البشرية والتقنية الحديثة.', 'Integrated solutions combining human expertise with modern technology.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {tx('جلسات استشارية صوتية وكتابية', 'Voice & Chat Counseling Sessions')}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'حجز موعد ميسر مع استشاريين متفوقين في مجالات العلاقات الزوجية، تربية المراهقين، والصحة النفسية عبر اتصال صوتي أو محادثة سرية.',
                'Easy booking with verified counselors specializing in marital harmony, parenting teens, and emotional wellness.'
              )}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {tx('مستشارك الأسري الذكي', 'Your Smart Family Advisor')}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'نموذج ذكاء اصطناعي مدرب على علوم التربية والتوافق الأسري لتقديم إجابات فورية واستشارات إرشادية على مدار 24 ساعة.',
                'An AI guide grounded in positive parenting and family dynamics offering calm, practical guidance 24/7.'
              )}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {tx('واحة السكينة والتنفس الموجه', 'Serenity Oasis & Guided Breathing')}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'تمارين تنفس عميق مهدئة لامتصاص توتر الخلافات، وتقييمات تأملية تساعدك على فهم الأنماط الوجدانية.',
                'Calming deep-breathing exercises to ease conflict tension, paired with structured relationship reflection assessments.'
              )}
            </p>
          </div>

        </div>
      </section>

      {/* 100% Free Public Access & Sponsorship Readiness Section */}
      <section className="space-y-8 bg-slate-50 dark:bg-white/5 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {tx('خدمة مجتمعية مجانية بالكامل للأسرة العربية', '100% Free Public Platform for Arab Families')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto">
            {tx(
              'جميع الأدوات الرقمية وموديلات الذكاء الاصطناعي المتخصصة مفتوحة مجاناً للجميع، بدعم من المساحات الإعلانية والشراكات المسؤولة.',
              'All digital family tools and 4 specialized AI advisors are open completely free to everyone, sustained by ethical advertising and sponsors.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6">

          <div className="p-6 rounded-3xl bg-[#0F5C5A] text-white border-2 border-[#C89B3C] shadow-xl space-y-4 relative">
            <span className={`absolute -top-3 ${isAr ? 'right-6' : 'left-6'} bg-[#C89B3C] text-slate-900 text-[10px] font-black px-3 py-1 rounded-full`}>
              {tx('مفتوحة للجميع 100%', '100% Open & Free')}
            </span>
            <h3 className="font-extrabold text-lg">
              {tx('العضوية الأسرية المجانية الشاملة', 'Full Free Family Access')}
            </h3>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-[#C89B3C]">{tx('مجاناً بالكامل', 'Completely Free')}</span>
            </div>
            <ul className="space-y-2 text-xs text-emerald-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('4 موديلات ذكاء اصطناعي متخصصة (الزوجية، التربية، السكينة، الشؤون العامة)', '4 Specialized AI Advisors (Marital, Parenting, Wellness, General)')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('رصيد مجاني كبير: 30 استشارة ذكية يومياً تتجدد كل 24 ساعة', 'Generous free balance: 30 AI advisor messages daily')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('فتح كامل لتحليل الحوارات، نمط الشريكين، ملفات الأبناء، والأكاديمية', 'Full free access to Dialogue Analysis, Couples Sync, Child Profiles & Academy')}</li>
            </ul>
            <button onClick={onStartApp} className="w-full py-3 rounded-2xl bg-[#C89B3C] text-slate-900 font-extrabold text-xs shadow-md hover:bg-[#b58a32] transition">
              {tx('ابدأ الاستشارة المجانية الآن', 'Start Using Mithaq Free')}
            </button>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
              {tx('استشارات الخبراء والرعاية الإعلانية', 'Optional Live Experts & Sponsorship')}
            </h3>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-[#0F5C5A] dark:text-[#C89B3C]">{tx('تمويل مجتمعي مستدام', 'Sustainable Model')}</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('دليل المستشارين البشريين اختياري لمن يطلب جلسة خاصة مباشرة', 'Optional 1-on-1 live human consultant sessions when deeper care is needed')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('مساحات إعلانية واضحة ومهيأة لـ Google AdSense والرعاة المباشرين', 'Clean ad placements ready for Google AdSense & direct family-friendly sponsors')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('بدون إعلانات داخل غرف الطوارئ أو محادثات المستشار الحساسة', 'Zero ads inside crisis support or private AI chat windows')}</li>
            </ul>
            <button onClick={onStartApp} className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition">
              {tx('استعراض الخدمات والوحدات', 'Explore All Services')}
            </button>
          </div>

        </div>
      </section>

    </div>
  );
};
