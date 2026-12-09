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

interface LandingPageProps {
  onStartApp: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartApp }) => {
  const { isAr, tx, formatPrice } = useLanguage();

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

      {/* Pricing Subscription Plans */}
      <section className="space-y-8 bg-slate-50 dark:bg-white/5 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {tx('خطط العضوية والاشتراك الأسري', 'Family Membership Plans')}
          </h2>
          <p className="text-xs text-slate-500">
            {tx('اختر الخطة المناسبة لاحتياجات أسرتك وراحتكم.', 'Choose the plan that best fits your family needs.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-6">

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
              {tx('العضوية الأساسية', 'Starter Membership')}
            </h3>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-[#0F5C5A] dark:text-[#C89B3C]">{tx('مجاناً', 'Free')}</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('دخول استشارات مستشارك الذكي (محدودة)', 'Access to Smart Advisor AI guidance (5/day)')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('قراءة المقالات ودليل التربية', 'Articles & Positive Parenting Guide')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {tx('حجز جلسات استشارية بأسعارها المعتادة', 'Standard-rate specialist session booking')}</li>
            </ul>
            <button onClick={onStartApp} className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs">
              {tx('بدء الاستخدام المجاني', 'Start Free')}
            </button>
          </div>

          <div className="p-6 rounded-3xl bg-[#0F5C5A] text-white border-2 border-[#C89B3C] shadow-xl space-y-4 relative">
            <span className={`absolute -top-3 ${isAr ? 'right-6' : 'left-6'} bg-[#C89B3C] text-slate-900 text-[10px] font-black px-3 py-1 rounded-full`}>
              {tx('الأكثر طلباً للأسرة', 'Most Popular')}
            </span>
            <h3 className="font-extrabold text-lg">
              {tx('باقة ميثاق الذهبية الأسرية', 'Mithaq Golden Family Plan')}
            </h3>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-[#C89B3C]">{formatPrice(199)}</span>
              <span className="text-xs text-emerald-100 font-bold">{tx('/ شهرياً', '/ month')}</span>
            </div>
            <ul className="space-y-2 text-xs text-emerald-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('خصم 10% على جلسات الاستشاريين المباشرة', '10% off live consultant sessions')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('محادثات مستشارك الذكي غير محدودة مع حفظ السجل', 'Unlimited Smart Advisor AI chats with history')}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#C89B3C]" /> {tx('تحليل الحوارات الأسرية ونمط الشريكين', 'Dialogue analysis & Couples Sync mode')}</li>
            </ul>
            <button onClick={onStartApp} className="w-full py-3 rounded-2xl bg-[#C89B3C] text-slate-900 font-extrabold text-xs shadow-md">
              {tx('الترقية إلى الباقة الذهبية', 'Upgrade to Golden Plan')}
            </button>
          </div>

        </div>
      </section>

    </div>
  );
};
