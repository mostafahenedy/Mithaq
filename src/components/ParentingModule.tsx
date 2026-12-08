import React, { useState } from 'react';
import { CheckCircle, Download } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const ParentingModule: React.FC = () => {
  const { isAr, tx } = useLanguage();
  const [activeAgeGroup, setActiveAgeGroup] = useState<'0-3' | '4-7' | '8-12' | '13-18'>('8-12');

  const ageData = isAr
    ? {
        '0-3': {
          title: 'مرحلة الطفولة المبكرة (0 - 3 سنوات)',
          focus: 'بناء الأمان العاطفي وتطوير النوم واللغة الأولى',
          tips: [
            'الاستجابة الفورية لبكاء الرضيع تبني جدار ثقة وأمان عاطفي ولا تعني الدلال المفرط.',
            'تقليل التعرض للشاشات تماماً قبل سن السنتين لدعم النمو اللغوي والذهني الطبيعي.',
            'قراءة القصص المصورة الملونة يومياً لتنمية الحصيلة اللغوية والارتباط الأمومي.',
          ],
        },
        '4-7': {
          title: 'مرحلة الطفولة المتوسطة (4 - 7 سنوات)',
          focus: 'غرس القيم الأولية واللعب الاستكشافي والتعبير عن المشاعر',
          tips: [
            'استخدام جدول المكافآت البصرية المشجعة للسلوكيات الإيجابية (كالترتيب وغسل الأسنان).',
            'تدريب الطفل على مسميات مشاعره: "أعلم أنك غاضب الآن لأن اللعبة كُسرت".',
            'إتاحة ساعة لعب حر يومياً في الهواء الطلق لتصريف الطاقة الزائدة.',
          ],
        },
        '8-12': {
          title: 'مرحلة الناشئة والمدرسة (8 - 12 سنة)',
          focus: 'بناء الثقة بالنفس وتنظيم وقت الشاشات والمسؤولية الذاتية',
          tips: [
            'الاتفاق على قوانين استخدام الهواتف والألعاب الإلكترونية بالمشاركة وليس بالإملاء.',
            'إشراك الطفل في مسؤوليات البيت الأسبوعية ليشعر بأنه عنصر مؤثر ومقدّر.',
            'الإنصات لقصص يومه المدرسي بدون إصدار أحكام سريعة أو توبيخ.',
          ],
        },
        '13-18': {
          title: 'مرحلة المراهقة (13 - 18 سنة)',
          focus: 'المصادقة والحوار الدافئ والاحترام المتبادل وبناء الشخصية',
          tips: [
            'التحول السلس من أسلوب "الآمر" إلى أسلوب "المستشار والصديق الداعم".',
            'احترام خصوصية المراهق واستئذانه قبل دخول غرفته لمنحه الأمان.',
            'مناقشة الأفكار والقيم بأسلوب حواري مقنع بدلاً من فرض القرارات.',
          ],
        },
      }
    : {
        '0-3': {
          title: 'Early Childhood (Ages 0 – 3)',
          focus: 'Building emotional security, healthy sleep & early language',
          tips: [
            'Promptly comforting a crying infant builds secure emotional trust, not spoiling.',
            'Avoid screens before age 2 to protect natural language and cognitive development.',
            'Read colorful picture books daily to nurture vocabulary and parent-child bonding.',
          ],
        },
        '4-7': {
          title: 'Middle Childhood (Ages 4 – 7)',
          focus: 'Instilling core values, exploratory play & emotional naming',
          tips: [
            'Use a visual positive-reinforcement chart for habits like tidying up and brushing teeth.',
            'Help your child name feelings: "I see you feel frustrated because the toy broke."',
            'Encourage an hour of active outdoor free play daily to channel energy naturally.',
          ],
        },
        '8-12': {
          title: 'School Age & Pre-Teens (Ages 8 – 12)',
          focus: 'Self-confidence, balanced screen limits & personal responsibility',
          tips: [
            'Co-create screen and gaming rules together instead of imposing one-sided mandates.',
            'Involve your child in weekly household roles so they feel valued and capable.',
            'Listen to their school-day stories without jumping to quick criticism or lecturing.',
          ],
        },
        '13-18': {
          title: 'Adolescence & Teens (Ages 13 – 18)',
          focus: 'Warm mentorship, mutual respect & independent character building',
          tips: [
            'Transition smoothly from an authoritative commander to a trusted advisor and ally.',
            'Respect privacy—knock before entering their room to foster mutual trust and safety.',
            'Discuss values and choices through open dialogue rather than rigid commands.',
          ],
        },
      };

  const activeGroupData = ageData[activeAgeGroup];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0F5C5A] text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="max-w-2xl relative z-10 space-y-2">
          <span className="text-[11px] bg-[#C89B3C] text-slate-900 font-extrabold px-3 py-1 rounded-full">
            {tx('دليل تربية الأبناء والتنشئة الإيجابية', 'Positive Parenting & Child Development Guide')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {tx('رعاية الأبناء حسب المراحل العمرية', 'Parenting Guidance by Age Stage')}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
            {tx(
              'نصائح تربوية موجهة، حلول صعوبات التعلم وفرط الحركة، وخطط تعديل السلوك برفق وحزم من أخصائيي ميثاق.',
              'Age-tailored parenting tips, learning & ADHD support strategies, and warm-firm behavioral plans curated by Mithaq specialists.'
            )}
          </p>
        </div>
      </div>

      {/* Age Group Selector Tabs */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: '0-3', label: tx('0 - 3 سنوات (الطفولة المبكرة)', '0 – 3 yrs (Early Childhood)') },
            { id: '4-7', label: tx('4 - 7 سنوات (الطفولة المتوسطة)', '4 – 7 yrs (Middle Childhood)') },
            { id: '8-12', label: tx('8 - 12 سنة (المدرسة والناشئة)', '8 – 12 yrs (Pre-Teens)') },
            { id: '13-18', label: tx('13 - 18 سنة (المراهقة)', '13 – 18 yrs (Teens)') },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveAgeGroup(tab.id as any)}
              className={`p-3 rounded-2xl text-xs font-bold transition text-center ${
                activeAgeGroup === tab.id
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Age Specific Content Display */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{activeGroupData.title}</h3>
          <p className="text-xs text-[#0F5C5A] dark:text-[#C89B3C] font-semibold mt-1">
            {tx('الهدف الأساسي للمرحلة:', 'Primary Stage Focus:')} {activeGroupData.focus}
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">
            {tx('توصيات ميثاق التربوية الذهبية:', "Mithaq's Golden Parenting Practices:")}
          </h4>
          {activeGroupData.tips.map((tip, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-[#0F5C5A]/5 dark:bg-white/5 border border-[#0F5C5A]/10 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-[#C89B3C] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">{tip}</p>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-2xl bg-[#0F5C5A] text-white text-xs font-bold hover:bg-[#157A77] transition flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#C89B3C]" />
            <span>{tx('تحميل جدول المكافآت والسلوك المطبوع (PDF)', 'Download Printable Reward Chart (PDF)')}</span>
          </button>
          <button className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 transition">
            {tx('استشارة أخصائي تربية أبناء', 'Consult a Parenting Specialist')}
          </button>
        </div>
      </div>

      {/* Specialized Topics Cards */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
          {tx('مواضيع تربوية خاصة وحلول معتمدة', 'Specialized Parenting Topics & Proven Solutions')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('تعديل السلوك والعناد', 'Managing Tantrums & Defiance')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'خطوات التعامل مع نوبات الغضب والعصيان دون الحاجة للصراخ أو العقاب البدني.',
                'Step-by-step techniques to de-escalate tantrums and defiance without yelling or harsh punishment.'
              )}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('فرط الحركة وتشتت الانتباه ADHD', 'ADHD & Focus Support')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'استراتيجيات تنظيم البيئة المدرسية والبيتية لدعم تركيز الطفل وإنجازه.',
                'Practical home and study-routine adjustments to boost focus, confidence, and follow-through.'
              )}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('صعوبات التعلم والمدرسة', 'Learning Difficulties & Schoolwork')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'طرق تحفيز الطفل على الواجبات المنزلية وتقوية مهارات القراءة والحساب.',
                'Gentle methods to motivate homework completion and strengthen reading and math foundations.'
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
