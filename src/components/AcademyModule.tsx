import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Star,
  Printer,
  ExternalLink,
  GraduationCap,
  CheckCircle2,
  SkipForward,
  Youtube
} from 'lucide-react';
import { Course, User } from '../types';
import { MOCK_COURSES } from '../data/platformCatalog';
import { useLanguage } from '../contexts/LanguageContext';

interface AcademyModuleProps {
  user: User;
  onUpgradeClick?: () => void;
}

interface LessonSlide {
  badgeAr: string;
  badgeEn: string;
  headingAr: string;
  headingEn: string;
  bodyAr: string;
  bodyEn: string;
  takeawayAr: string;
  takeawayEn: string;
}

const LESSON_VIDEO_SLIDES: Record<string, { durationSec: number; youtubeQuery: string; slides: LessonSlide[] }> = {
  'l-1': {
    durationSec: 48,
    youtubeQuery: 'تأهيل+المقبلين+على+الزواج+خارطة+التوقعات',
    slides: [
      {
        badgeAr: 'المشهد 01 • التوقعات قبل الزواج',
        badgeEn: 'Scene 01 • Pre-Marital Expectations',
        headingAr: 'لماذا تنشأ صدمات السنة الأولى؟',
        headingEn: 'Why Do First-Year Shocks Happen?',
        bodyAr: 'أغلب خلافات البداية لا تأتي من سوء النية، بل من توقعات صامتة لم يتفق عليها الزوجان قبل العقد.',
        bodyEn: 'Most early conflicts stem not from bad intent, but from unspoken expectations never discussed before marriage.',
        takeawayAr: 'الوضوح قبل الارتباط يوفر سنوات من سوء الفهم.',
        takeawayEn: 'Clarity before commitment saves years of friction.'
      },
      {
        badgeAr: 'المشهد 02 • الملفات الخمسة الأساسية',
        badgeEn: 'Scene 02 • The 5 Core Pillars',
        headingAr: 'ناقشا 5 ملفات بهدوء: السكن، المال، العمل، الأهل، والإنجاب',
        headingEn: 'Discuss 5 Topics Calmly: Home, Finance, Work, Family & Kids',
        bodyAr: 'اتفقا على طريقة إدارة المصروف الشهري، وحدود زيارة الأهل، وتوقيت الإنجاب دون ضغط أو مقارنة.',
        bodyEn: 'Align on monthly budgeting, family visit boundaries, and parenthood timing without comparison.',
        takeawayAr: 'ميثاق الاتفاق المكتوب يطمئن الطرفين.',
        takeawayEn: 'A shared written understanding brings peace to both.'
      },
      {
        badgeAr: 'المشهد 03 • لغة التقدير اليومية',
        badgeEn: 'Scene 03 • Daily Appreciation',
        headingAr: 'كيف نبني رصيد المودة قبل أول خلاف؟',
        headingEn: 'Building Emotional Savings Before Conflict',
        bodyAr: 'كلمة الشكر الصادقة والإنصات لعشر دقائق يومياً تبني رصيداً عاطفياً يمتص توتر الخلافات العابرة.',
        bodyEn: 'Sincere gratitude and 10 minutes of daily listening build an emotional reserve that absorbs stress.',
        takeawayAr: 'المودة عادة يومية تُصنع في الأوقات الهادئة.',
        takeawayEn: 'Affection is a daily habit built in calm moments.'
      },
      {
        badgeAr: 'المشهد 04 • تمرين عملي',
        badgeEn: 'Scene 04 • Practical Exercise',
        headingAr: 'تمرين الجلسة: اكتب 3 قيم لا تقبل التنازل و3 نقاط مرنة',
        headingEn: 'Exercise: List 3 Core Values & 3 Flexible Areas',
        bodyAr: 'تبادل الورقة مع شريكك في جلسة هادئة بنية الفهم لا بنية المحاسبة أو فرض الشروط.',
        bodyEn: 'Share your notes gently with the intention to understand, not to demand.',
        takeawayAr: 'التفاهم يبدأ حين يسمع كل طرف خوف واحتياج الآخر.',
        takeawayEn: 'Understanding starts when both hear each other’s needs.'
      }
    ]
  },
  'l-2': {
    durationSec: 48,
    youtubeQuery: 'فن+الحوار+الزوجي+وإدارة+الخلافات',
    slides: [
      {
        badgeAr: 'المشهد 01 • قاعدة الدقائق الخمس',
        badgeEn: 'Scene 01 • The 5-Minute Rule',
        headingAr: 'لا تدخلا الحوار وقت ذروة الغضب',
        headingEn: 'Never Debate at Peak Anger',
        bodyAr: 'حين يرتفع الصوت أو نبض القلب، يتعطل التفكير المنطقي؛ اطلبا هدنة 20 دقيقة بقول: أريد أن أسمعك بهدوء.',
        bodyEn: 'When voices rise, logic shuts down. Agree on a 20-minute cool-down pause with reassurance.',
        takeawayAr: 'التأجيل المؤقت يحمي الكلمات من التجريح.',
        takeawayEn: 'A respectful pause protects words from wounding.'
      },
      {
        badgeAr: 'المشهد 02 • لغة «أنا» بدل «أنت»',
        badgeEn: 'Scene 02 • "I" Statements vs Blame',
        headingAr: 'عبّر عن شعورك دون اتهام نية الطرف الآخر',
        headingEn: 'Express Feelings Without Attacking Intent',
        bodyAr: 'بدلاً من «أنت دائماً تهملني»، قل: «أنا أشعر بالوحدة حين يطول يومنا دون حديث، وأحتاج لقربك».',
        bodyEn: 'Instead of "You always ignore me", say "I feel lonely on busy days and miss talking with you."',
        takeawayAr: 'الطلب اللطيف يفتح القلب، والاتهام يبني الدفاع.',
        takeawayEn: 'Gentle requests open hearts; blame triggers defense.'
      },
      {
        badgeAr: 'المشهد 03 • قاعدة المشكلة الواحدة',
        badgeEn: 'Scene 03 • One Topic at a Time',
        headingAr: 'تجنب فتح ملفات الماضي أثناء الخلاف الحالي',
        headingEn: 'Avoid Bringing Past Archives Into Today’s Talk',
        bodyAr: 'تراكم الملفات القديمة يجعل أبسط خلاف يبدو مستحيلاً؛ ركّزا على موقف اليوم والحل العملي له.',
        bodyEn: 'Stacking old grievances makes small issues overwhelming. Stay focused on today’s solution.',
        takeawayAr: 'الخلاف الصحي ينتهي بخطوة عملية واضحة.',
        takeawayEn: 'Healthy disagreement ends with one clear next step.'
      },
      {
        badgeAr: 'المشهد 04 • المصالحة السريعة',
        badgeEn: 'Scene 04 • Repair Attempts',
        headingAr: 'علامة السلام المتفق عليها بين الزوجين',
        headingEn: 'Your Shared Peace Signal',
        bodyAr: 'اتفقا على إشارة أو عبارة لطيفة لكسر الجليد بعد التوتر، لأن كرامة البيت فوق الانتصار في الجدال.',
        bodyEn: 'Agree on a warm signal to break tension—saving the home matters more than winning an argument.',
        takeawayAr: 'انتصار العلاقة هو الفوز الحقيقي للطرفين.',
        takeawayEn: 'When the marriage wins, both partners win.'
      }
    ]
  },
  'l-3': {
    durationSec: 48,
    youtubeQuery: 'الحدود+الصحية+مع+الأهل+في+الزواج',
    slides: [
      {
        badgeAr: 'المشهد 01 • برّ الوالدين واستقلال البيت',
        badgeEn: 'Scene 01 • Respecting Parents & Marital Privacy',
        headingAr: 'لا تعارض بين برّ الأهل وخصوصية البيت الزوجي',
        headingEn: 'Honoring Parents While Protecting Home Privacy',
        bodyAr: 'الإكرام والزيارة والود واجب، وفي الوقت نفسه أسرار البيت وخلافاته تبقى داخل جدران الأسرة.',
        bodyEn: 'Respect and warmth toward parents go hand-in-hand with keeping private marital matters inside your home.',
        takeawayAr: 'الخصوصية تحفظ محبة الأهل للشريكين.',
        takeawayEn: 'Privacy preserves mutual affection between families.'
      },
      {
        badgeAr: 'المشهد 02 • إدارة تدخل الأقارب',
        badgeEn: 'Scene 02 • Handling External Interference',
        headingAr: 'كل زوج مسؤول عن وضع الحدود اللطيفة مع أهله هو',
        headingEn: 'Each Partner Handles Their Own Side Gently',
        bodyAr: 'تجنبا المواجهة المباشرة مع أهل الطرف الآخر؛ يتولى كل شريك توضيح حدود الخصوصية لأهله بلطف وأدب.',
        bodyEn: 'Avoid clashing with in-laws directly; each partner communicates gentle boundaries to their own family.',
        takeawayAr: 'الحدة تفسد الود، واللطف الحازم يفرض الاحترام.',
        takeawayEn: 'Warm firmness earns lasting respect.'
      },
      {
        badgeAr: 'المشهد 03 • جبهة موحدة',
        badgeEn: 'Scene 03 • United Front',
        headingAr: 'اتفقا على القرار داخل الغرفة المغلقة قبل إعلانه',
        headingEn: 'Agree Privately Before Sharing Decisions',
        bodyAr: 'تضارب أقوال الزوجين أمام الآخرين يفتح باب التدخل؛ تحاورا سراً واظهرا برأي موحد.',
        bodyEn: 'Disagreeing in front of others invites interference. Align privately first.',
        takeawayAr: 'الاتحاد الداخلي يغلق ثغرات التوتر الخارجي.',
        takeawayEn: 'Internal unity prevents external pressure.'
      },
      {
        badgeAr: 'المشهد 04 • خطة التوازن الأسبوعية',
        badgeEn: 'Scene 04 • Weekly Balance Plan',
        headingAr: 'موازنة وقت الأسرة الصغيرة وصلة الرحم',
        headingEn: 'Balancing Couple Time & Family Visits',
        bodyAr: 'خصصا وقتاً ثابتاً للبيت وللأبناء وآخر لصلة الرحم دون إفراط يرهق خصوصية الأسرة.',
        bodyEn: 'Schedule dedicated family time alongside warm extended-family visits without burnout.',
        takeawayAr: 'التوازن هو سر استدامة المودة مع الجميع.',
        takeawayEn: 'Balance keeps love healthy for everyone.'
      }
    ]
  },
  'l-4': {
    durationSec: 48,
    youtubeQuery: 'التربية+الإيجابية+عناد+الأطفال',
    slides: [
      {
        badgeAr: 'المشهد 01 • ما وراء عناد الطفل',
        badgeEn: 'Scene 01 • Behind Child Stubbornness',
        headingAr: 'العناد ليس تحدياً لكرامتك، بل بحث عن الاستقلال أو الأمان',
        headingEn: 'Defiance Is a Need for Autonomy or Safety',
        bodyAr: 'الطفل العنيد غالباً يختبر حدود الأمان أو يشعر أنه لا يملك أي خيار؛ فهم الدافع يطفئ نصف الغضب.',
        bodyEn: 'Children push back when feeling unheard or powerless; understanding the root lowers parent frustration.',
        takeawayAr: 'هدوء المربي هو المرساة التي يتزن بها الطفل.',
        takeawayEn: 'A calm parent is the anchor a child mirrors.'
      },
      {
        badgeAr: 'المشهد 02 • الخيار المحدود بدل الأمر المباشر',
        badgeEn: 'Scene 02 • Limited Choices',
        headingAr: 'اعطِ الطفل خيارين كلاهما مقبول لديك',
        headingEn: 'Offer Two Acceptable Choices',
        bodyAr: 'بدلاً من «أغلق الشاشة فوراً!» قل: «هل تفضل إنهاء اللعب الآن أم بعد 5 دقائق عند رنين المنبه؟».',
        bodyEn: 'Instead of "Turn it off now!", say "Would you like to stop now or in 5 minutes when the timer rings?"',
        takeawayAr: 'الشعور بالاختيار يقلل المقاومة بنسبة كبيرة.',
        takeawayEn: 'Healthy choices dramatically reduce power struggles.'
      },
      {
        badgeAr: 'المشهد 03 • الاحتواء قبل التوجيه',
        badgeEn: 'Scene 03 • Connect Before Correct',
        headingAr: 'سمِّ مشاعر الطفل أولاً ثم ضع القاعدة الثابتة',
        headingEn: 'Name the Feeling First, Then Hold the Boundary',
        bodyAr: 'قل: «أفهم أنك غاضب لأن وقت اللعب انتهى، ومع ذلك وقت النوم الآن» — حزمٌ دون صراخ.',
        bodyEn: 'Say: "I know you feel upset that playtime ended, and now it is bedtime"—firmness without yelling.',
        takeawayAr: 'الحزم اللطيف يبني الطاعة الواعية لا الخوف.',
        takeawayEn: 'Warm firmness builds inner discipline, not fear.'
      },
      {
        badgeAr: 'المشهد 04 • تطبيق اليوم',
        badgeEn: 'Scene 04 • Today’s Practice',
        headingAr: 'قاعدة النزول لمستوى نظر الطفل عند التوجيه',
        headingEn: 'Kneel to Eye Level When Guiding',
        bodyAr: 'التواصل البصري الدافئ وبنبرة منخفضة يوصل الرسالة أسرع عشرات المرات من الصراخ عن بُعد.',
        bodyEn: 'Calm eye contact reaches a child’s heart ten times faster than shouting across the room.',
        takeawayAr: 'التربية اتصال قلبي قبل أن تكون أوامر.',
        takeawayEn: 'Parenting is connection before correction.'
      }
    ]
  },
  'l-5': {
    durationSec: 48,
    youtubeQuery: 'نظام+المكافأة+والتحفيز+الإيجابي+للأطفال',
    slides: [
      {
        badgeAr: 'المشهد 01 • الفرق بين المكافأة والرشوة',
        badgeEn: 'Scene 01 • Reward vs Bribe',
        headingAr: 'المكافأة تتبع السلوك المتفق عليه، ولا تشتري السكوت',
        headingEn: 'Rewards Reinforce Effort; Bribes Pacify Tantrums',
        bodyAr: 'إعطاء الحلوى أثناء البكاء يعلم الطفل أن الصراخ يجلب المكاسب؛ اما الاتفاق المسبق فيبني المسؤولية.',
        bodyEn: 'Giving treats during a meltdown teaches screaming pays off; pre-agreed goals build responsibility.',
        takeawayAr: 'كافئ الجهد والمثابرة لا البكاء والضغط.',
        takeawayEn: 'Reward consistent effort, never tantrums.'
      },
      {
        badgeAr: 'المشهد 02 • جدول النجوم الواضح',
        badgeEn: 'Scene 02 • Visual Progress Board',
        headingAr: 'ركّز على 3 عادات فقط في الأسبوع حتى لا يتشتت الطفل',
        headingEn: 'Focus on Just 3 Habits Weekly',
        bodyAr: 'مثلاً: ترتيب السرير، أداء الواجب في موعده، والحديث بلطف؛ النجاح المتكرر يرفع ثقة الطفل بنفسه.',
        bodyEn: 'Pick 3 clear habits like making the bed, timely homework, and kind tone to build momentum.',
        takeawayAr: 'الإنجازات الصغيرة المتراكمة تصنع شخصية مسؤولة.',
        takeawayEn: 'Small consistent wins build lasting confidence.'
      },
      {
        badgeAr: 'المشهد 03 • مكافآت معنوية تفوق الماديات',
        badgeEn: 'Scene 03 • Meaningful Non-Material Rewards',
        headingAr: 'اجعل أغلى مكافأة هي وقتاً خاصاً مع الأب أو الأم',
        headingEn: 'Make Quality Time the Highest Reward',
        bodyAr: 'اختيار وجبة العشاء، قصة قبل النوم، أو نزهة مع الأب تقوّي الارتباط العاطفي أكثر من الهدايا.',
        bodyEn: 'Choosing family dinner or a 1-on-1 walk builds deeper joy than toys or sweets.',
        takeawayAr: 'حضورك الحقيقي هو أثمن هدية لطفلك.',
        takeawayEn: 'Your undivided presence is the richest gift.'
      },
      {
        badgeAr: 'المشهد 04 • مدح السلوك لا الشخص',
        badgeEn: 'Scene 04 • Praise Effort, Not Labels',
        headingAr: 'قل «أعجبني صبرك في حل المسألة» بدل «أنت عبقري»',
        headingEn: 'Praise Persistence Over Fixed Labels',
        bodyAr: 'مدح الجهد يزرع عقلية النمو ويجعل الطفل يواجه التحديات دون خوف من الفشل.',
        bodyEn: 'Praising persistence builds resilience so kids embrace challenges without fear.',
        takeawayAr: 'التشجيع المحدد يصنع طفلاً واثقاً مثابراً.',
        takeawayEn: 'Specific encouragement builds resilient children.'
      }
    ]
  }
};

export const AcademyModule: React.FC<AcademyModuleProps> = ({ user }) => {
  const { isAr, tx } = useLanguage();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Interactive Video Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [lessonTimeSec, setLessonTimeSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [completedLessons, setCompletedLessons] = useState<string[]>(['l-1']);
  const spokenSlideRef = useRef<string>('');

  const activeLesson = selectedCourse?.lessons[activeLessonIdx];
  const lessonData = activeLesson
    ? LESSON_VIDEO_SLIDES[activeLesson.id] || LESSON_VIDEO_SLIDES['l-1']
    : LESSON_VIDEO_SLIDES['l-1'];
  const totalLessonSec = lessonData.durationSec;
  const slideDuration = totalLessonSec / lessonData.slides.length;
  const activeSlideIndex = Math.min(
    lessonData.slides.length - 1,
    Math.floor(lessonTimeSec / slideDuration)
  );
  const activeSlide = lessonData.slides[activeSlideIndex];

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    spokenSlideRef.current = '';
  };

  // Speak current video slide when playing with voice enabled
  useEffect(() => {
    if (!selectedCourse || !activeLesson || !isPlaying || !voiceEnabled) {
      stopSpeech();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const slideKey = `${activeLesson.id}-${activeSlideIndex}-${isAr ? 'ar' : 'en'}`;
    if (spokenSlideRef.current === slideKey) return;
    spokenSlideRef.current = slideKey;

    window.speechSynthesis.cancel();
    const text = isAr
      ? `${activeSlide.headingAr}. ${activeSlide.bodyAr}. الخلاصة: ${activeSlide.takeawayAr}`
      : `${activeSlide.headingEn}. ${activeSlide.bodyEn}. Key takeaway: ${activeSlide.takeawayEn}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = isAr ? 'ar-SA' : 'en-US';
    utter.rate = playbackSpeed;
    window.speechSynthesis.speak(utter);
  }, [selectedCourse?.id, activeLesson?.id, activeSlideIndex, isPlaying, voiceEnabled, playbackSpeed, isAr]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Advance video timeline smoothly when playing
  useEffect(() => {
    if (!isPlaying || !selectedCourse) return;
    const interval = window.setInterval(() => {
      setLessonTimeSec((prev) => {
        const next = prev + 0.25 * playbackSpeed;
        if (next >= totalLessonSec) {
          setIsPlaying(false);
          if (activeLesson && !completedLessons.includes(activeLesson.id)) {
            setCompletedLessons((curr) => [...curr, activeLesson.id]);
          }
          return totalLessonSec;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, selectedCourse?.id, playbackSpeed, totalLessonSec, activeLesson?.id]);

  const handleOpenCourse = (crs: Course) => {
    stopSpeech();
    setSelectedCourse(crs);
    setActiveLessonIdx(0);
    setLessonTimeSec(0);
    setIsPlaying(true);
  };

  const handleSelectLesson = (idx: number) => {
    stopSpeech();
    setActiveLessonIdx(idx);
    setLessonTimeSec(0);
    setIsPlaying(true);
  };

  const handleReplay = () => {
    stopSpeech();
    setLessonTimeSec(0);
    setIsPlaying(true);
  };

  const formatSec = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0F5C5A] text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="max-w-2xl relative z-10 space-y-2">
          <span className="text-[11px] bg-[#C89B3C] text-slate-900 font-extrabold px-3 py-1 rounded-full">
            {tx('أكاديمية ميثاق للتدريب الأسري • مجانية بالكامل', 'Mithaq Family Training Academy • 100% Free')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5D06B]">
            {tx('دورات الماستر كلاس وشهادات الإنجاز', 'Masterclasses & Completion Certificates')}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
            {tx(
              'دروس فيديو تفاعلية ومسموعة مفتوحة مجاناً لجميع الأسر العربية لتأهيل المقبلين على الزواج وتنمية مهارات الوالدية.',
              'Interactive narrated video masterclasses open 100% free to all Arab families for couples preparation and conscious parenting.'
            )}
          </p>
        </div>
      </div>

      {!selectedCourse ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MOCK_COURSES.map((crs) => {
            return (
              <div
                key={crs.id}
                onClick={() => handleOpenCourse(crs)}
                className="bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] rounded-3xl overflow-hidden border-2 border-[#C89B3C]/50 hover:border-[#F5D06B] shadow-lg hover:shadow-2xl transition cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="h-48 relative overflow-hidden">
                    <img src={crs.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#062322] via-transparent to-transparent" />
                    <span className="absolute top-3 end-3 bg-[#0F5C5A] text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md border border-[#C89B3C]/40">
                      {crs.categoryAr}
                    </span>
                    <span className="absolute top-3 start-3 bg-[#C89B3C] text-slate-900 text-[10px] font-black px-2.5 py-1 rounded-full shadow-md">
                      {tx('متاحة مجاناً للجميع', 'Free Public Access')}
                    </span>
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between text-xs text-white/80 font-medium">
                      <span>⏱ {crs.duration}</span>
                      <span>
                        • {crs.lessonsCount} {tx('درس فيديو تفاعلي', 'interactive lessons')}
                      </span>
                      <div className="flex items-center gap-1 text-[#F5D06B] font-bold">
                        <Star className="w-3.5 h-3.5 fill-[#F5D06B] text-[#F5D06B]" />
                        <span>{crs.rating}</span>
                      </div>
                    </div>

                    <h3 className="font-black text-lg sm:text-xl text-[#F5D06B] group-hover:text-amber-200 transition leading-snug">
                      {crs.title}
                    </h3>

                    <p className="text-xs text-white/85 leading-relaxed line-clamp-2">{crs.description}</p>
                  </div>
                </div>

                <div className="p-6 pt-3 flex items-center justify-between border-t border-white/15">
                  <div className="flex items-center gap-2">
                    <img src={crs.instructorAvatar} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-[#C89B3C]" />
                    <div>
                      <h4 className="font-bold text-xs text-white">{crs.instructorName}</h4>
                      <p className="text-[10px] text-[#E8C56E]">{crs.instructorTitle}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl bg-[#C89B3C] text-slate-950 font-black text-xs hover:bg-amber-300 transition shadow-sm flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>{tx('تشغيل الفيديوهات مجاناً', 'Watch Free Videos')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Interactive Video Lesson Player View */
        <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-[10px] text-[#0F5C5A] dark:text-[#C89B3C] font-bold block">{selectedCourse.categoryAr}</span>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">{selectedCourse.title}</h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCertificateModal(true)}
                className="px-3.5 py-2 rounded-xl bg-[#C89B3C] text-slate-900 font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Award className="w-4 h-4" />
                <span>{tx('شهادة الإنجاز المجانية', 'Free Certificate')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setIsPlaying(false);
                  setSelectedCourse(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {tx('رجوع للدورات', 'Back to Courses')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Interactive Animated Video Player */}
            <div className="lg:col-span-2 rounded-3xl overflow-hidden bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] border-2 border-[#C89B3C]/50 text-white shadow-2xl flex flex-col justify-between">
              {/* Top Video Bar */}
              <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#C89B3C] text-slate-950 text-[10px] font-black">
                  {isAr ? activeSlide.badgeAr : activeSlide.badgeEn}
                </span>
                <span className="text-[11px] font-bold text-white/80">
                  {tx('المدرب:', 'Instructor:')} {selectedCourse.instructorName}
                </span>
              </div>

              {/* Animated Visual Slide Stage */}
              <div className="px-6 py-7 min-h-[240px] flex flex-col justify-center space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeLesson?.id}-${activeSlideIndex}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-3"
                  >
                    <h4 className="text-xl sm:text-2xl font-black text-[#F5D06B] leading-snug">
                      {isAr ? activeSlide.headingAr : activeSlide.headingEn}
                    </h4>
                    <p className="text-sm sm:text-base text-white/95 leading-relaxed font-medium">
                      {isAr ? activeSlide.bodyAr : activeSlide.bodyEn}
                    </p>
                    <div className="p-3.5 rounded-2xl bg-black/30 border border-[#C89B3C]/40 flex items-center gap-2 text-xs font-bold text-[#F5D06B]">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>
                        {tx('خلاصة الدرس:', 'Key Takeaway:')}{' '}
                        <span className="text-white">{isAr ? activeSlide.takeawayAr : activeSlide.takeawayEn}</span>
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Video Progress Bar & Controls */}
              <div className="px-5 py-4 bg-black/40 border-t border-white/15 space-y-3">
                {/* Chapter Bars */}
                <div className="flex items-center gap-1.5" dir="ltr">
                  {lessonData.slides.map((sl, i) => {
                    const start = i * slideDuration;
                    const end = (i + 1) * slideDuration;
                    const pct =
                      lessonTimeSec >= end
                        ? 100
                        : lessonTimeSec <= start
                          ? 0
                          : ((lessonTimeSec - start) / slideDuration) * 100;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          setLessonTimeSec(start);
                          setIsPlaying(true);
                        }}
                        aria-label={`Chapter ${i + 1}`}
                        className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden hover:h-2.5 transition-all cursor-pointer"
                      >
                        <div
                          className="h-full bg-gradient-to-r from-[#C89B3C] to-[#F5D06B]"
                          style={{ width: `${pct}%` }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (lessonTimeSec >= totalLessonSec) {
                          handleReplay();
                        } else {
                          setIsPlaying((p) => !p);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#C89B3C] hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md transition"
                    >
                      {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
                      <span>{isPlaying ? tx('إيقاف مؤقت', 'Pause') : tx('تشغيل الدرس', 'Play Video')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReplay}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                      title={tx('إعادة من البداية', 'Replay')}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setVoiceEnabled((v) => !v)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        voiceEnabled
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                          : 'bg-white/10 text-white/75'
                      }`}
                    >
                      {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      <span>{voiceEnabled ? tx('الشرح الصوتي يعمل', 'Voice On') : tx('بدون صوت', 'Muted')}</span>
                    </button>

                    <span className="text-xs font-mono text-white/80 px-1" dir="ltr">
                      {formatSec(lessonTimeSec)} / {formatSec(totalLessonSec)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPlaybackSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-black text-[#F5D06B]"
                    >
                      {playbackSpeed}x
                    </button>

                    {activeLessonIdx < selectedCourse.lessons.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleSelectLesson(activeLessonIdx + 1)}
                        className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white flex items-center gap-1"
                      >
                        <span>{tx('الدرس التالي', 'Next Lesson')}</span>
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <a
                      href={`https://www.youtube.com/results?search_query=${lessonData.youtubeQuery}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Youtube className="w-3.5 h-3.5" />
                      <span>{tx('محاضرات يوتيوب', 'YouTube Videos')}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Lessons List Playlist */}
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                {tx(`قائمة دروس الدورة (${selectedCourse.lessons.length}):`, `Course Lessons (${selectedCourse.lessons.length}):`)}
              </h4>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {selectedCourse.lessons.map((lesson, idx) => {
                  const isCompleted = completedLessons.includes(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => handleSelectLesson(idx)}
                      className={`w-full p-3.5 rounded-2xl text-start text-xs font-bold transition flex items-center justify-between border ${
                        activeLessonIdx === idx
                          ? 'bg-[#0F5C5A] text-[#F5D06B] border-[#C89B3C] shadow-md'
                          : 'bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-[#0F5C5A]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] shrink-0">
                          {isCompleted ? '✓' : idx + 1}
                        </span>
                        <span>{lesson.title}</span>
                      </div>
                      <span className="text-[10px] opacity-80">{lesson.duration}</span>
                    </button>
                  );
                })}
              </div>

              {activeLesson && (
                <button
                  type="button"
                  onClick={() => {
                    if (!completedLessons.includes(activeLesson.id)) {
                      setCompletedLessons((curr) => [...curr, activeLesson.id]);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {completedLessons.includes(activeLesson.id)
                      ? tx('تم إتمام هذا الدرس', 'Lesson Completed')
                      : tx('تحديد الدرس كمكتمل', 'Mark Lesson Complete')}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Real Free Accredited External Courses (Edraak & Rwaq) */}
      {!selectedCourse && (
        <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0F5C5A] text-[#C89B3C] flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                  {tx('دورات مجانية موصى بها من المنصات العربية الرائدة (إدراك ورواق)', 'Recommended Free Courses from Edraak & Rwaq')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tx('دورات حقيقية مجانية بالكامل في التربية والذكاء العاطفي وتأهيل المقبلين على الزواج', '100% free accredited Arabic courses in parenting, emotional intelligence & marriage prep')}
                </p>
              </div>
            </div>
            <a
              href="https://www.edraak.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-extrabold hover:bg-[#157A77] transition flex items-center gap-1.5"
            >
              <span>{tx('تصفح جميع الدورات المجانية', 'Browse All Free Courses')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#C89B3C]" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                platform: 'منصة إدراك (Edraak)',
                title: tx('مساق أسس التربية السليمة', 'Foundations of Sound Parenting'),
                instructor: tx('د. هشام حمودة — أستاذ طب نفس الأطفال', 'Dr. Hesham Hamouda — Child Psychiatry'),
                summary: tx('يتناول التربية الإيجابية، التعامل مع العناد والمراهقين، وتأثير الشاشات والألعاب على الأبناء.', 'Covers positive discipline, handling teen resistance, and healthy digital habits.'),
                url: 'https://www.edraak.org/'
              },
              {
                platform: 'منصة إدراك (Edraak)',
                title: tx('الذكاء العاطفي وبناء العلاقات', 'Emotional Intelligence & Relationships'),
                instructor: tx('مساق مجاني بشهادة إتمام', 'Free Course with Certificate'),
                summary: tx('تطوير الوعي بالذات، ضبط الانفعال والغضب، وحل الخلافات الأسرية بتوازن وعقلانية.', 'Build self-awareness, regulate anger, and resolve family conflict calmly.'),
                url: 'https://www.edraak.org/'
              },
              {
                platform: 'منصة رواق (Rwaq)',
                title: tx('تأهيل المقبلين على الزواج وتربية الثقة', 'Pre-Marital Readiness & Child Confidence'),
                instructor: tx('محاضرات أكاديمية مجانية', 'Free Academic Lectures'),
                summary: tx('مهارات تأسيس بيت مستقر، الإدارة المالية للأسرة، وتعزيز الثقة بالنفس لدى الأبناء.', 'Skills for building a stable home, household budgeting, and raising confident kids.'),
                url: 'https://www.rwaq.org/'
              }
            ].map((ext, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-[#072B2A] text-white border border-[#C89B3C]/50 flex flex-col justify-between space-y-4 shadow-md"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#C89B3C] text-slate-950">
                    {ext.platform}
                  </span>
                  <h4 className="font-black text-base text-[#F5D06B] leading-snug">{ext.title}</h4>
                  <p className="text-[11px] font-bold text-emerald-200">{ext.instructor}</p>
                  <p className="text-xs text-white/90 leading-relaxed">{ext.summary}</p>
                </div>
                <a
                  href={ext.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black flex items-center justify-center gap-1.5 transition border border-white/20"
                >
                  <span>{tx('فتح الدورة مجاناً', 'Open Free Course')}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#C89B3C]" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Completion Certificate Modal Preview */}
      {showCertificateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#F8F7F3] dark:bg-[#0B1A19] rounded-3xl max-w-2xl w-full p-8 shadow-2xl border-4 border-[#C89B3C] text-center space-y-6 relative animate-in zoom-in-95">
            <button
              onClick={() => setShowCertificateModal(false)}
              className="absolute top-4 end-4 p-2 rounded-xl text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>

            <div className="space-y-2">
              <div className="w-16 h-16 rounded-full bg-[#0F5C5A] text-[#C89B3C] font-black text-2xl flex items-center justify-center mx-auto shadow-md">
                {tx('م', 'M')}
              </div>
              <span className="text-xs font-black text-[#0F5C5A] dark:text-[#C89B3C] tracking-widest uppercase">
                {tx('أكاديمية ميثاق للتدريب والاستشارات الأسرية', 'Mithaq Family Training & Counseling Academy')}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {tx('شهادة إنجاز واجتياز دورة', 'Certificate of Completion')}
              </h2>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
              {tx('تشهد منصة ميثاق بأن المستفيد الكريم', 'Mithaq Academy proudly certifies that')}{' '}
              <strong className="text-[#0F5C5A] dark:text-[#C89B3C]">{user.name}</strong>{' '}
              {tx('قد أتم بنجاح متطلبات الدورة التدريبية المعتمدة:', 'has successfully completed the certified training program:')}
            </p>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#122625] border border-[#C89B3C]/30 shadow-sm">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {selectedCourse?.title || tx('بناء الميثاق الزوجي والتفاهم المستدام', 'Building a Sustainable Marital Charter')}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {tx(
                  `بواقع ${selectedCourse?.duration || '4 ساعات'} تدريبية معتمدة`,
                  `Accredited training duration: ${selectedCourse?.duration || '4 hours'}`
                )}
              </p>
            </div>

            <div className="pt-4 flex items-center justify-center gap-4">
              <button
                onClick={() => window.print()}
                className="px-6 py-2.5 rounded-2xl bg-[#0F5C5A] text-white text-xs font-bold flex items-center gap-2"
              >
                <Printer className="w-4 h-4 text-[#C89B3C]" />
                <span>{tx('طباعة الشهادة الرسمية', 'Print Official Certificate')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
