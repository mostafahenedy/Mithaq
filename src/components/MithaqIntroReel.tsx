import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  Home,
  Sparkles,
  ShieldCheck,
  Lock,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Users,
  Brain,
  HeartHandshake,
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  UserCheck,
  BookOpen,
  Headphones,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  Target
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { MITHAQ_LOGO_SRC } from './BrandLogo';

interface MithaqIntroReelProps {
  onStartAction?: () => void;
  onNavigateToTab?: (tabId: string) => void;
}

const INTRO_AUDIO_SRC = '/assets/aistudio/_____-1_86a889b1.mp3';
const TOTAL_DURATION_SEC = 46.1;

interface ServiceItem {
  tabId: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
  sceneGroup: 3 | 4 | 5;
}

const PLATFORM_SERVICES: ServiceItem[] = [
  // Scene 4 (21.0s - 27.0s): User-prioritized core assessment, courses, audio & reading library
  {
    tabId: 'tests',
    titleAr: 'اختبار لغات الحب الخمس',
    titleEn: '5 Love Languages Test',
    descAr: 'اختبار تفاعلي فوري لفهم لغة الحب والتقدير',
    descEn: 'Instant interactive love languages quiz',
    icon: ClipboardCheck,
    sceneGroup: 3
  },
  {
    tabId: 'academy',
    titleAr: 'دورات الأكاديمية والمشاريع',
    titleEn: 'Academy Courses & Programs',
    descAr: 'دورات أسرية وتربوية مجانية من إدراك ورواق',
    descEn: 'Free accredited family courses (Edraak & Rwaq)',
    icon: GraduationCap,
    sceneGroup: 3
  },
  {
    tabId: 'audio-library',
    titleAr: 'المكتبة الصوتية والبودكاست',
    titleEn: 'Audio Library & Podcasts',
    descAr: 'حلقات د. ياسر الحزيمي وملفات صوتية هادئة',
    descEn: 'Dr. Yasser Al-Hazimi talks & family podcasts',
    icon: Headphones,
    sceneGroup: 3
  },
  {
    tabId: 'articles',
    titleAr: 'مكتبة المقالات الاستشارية',
    titleEn: 'Counseling Articles & Books',
    descAr: 'مقالات علمية وكتب أسرية مختارة للحياة الزوجية',
    descEn: 'Curated counseling articles & family books',
    icon: BookOpen,
    sceneGroup: 3
  },
  // Scene 5 (27.0s - 37.8s): Community forum, mental support, human counseling & parenting
  {
    tabId: 'community',
    titleAr: 'مجتمع الأسرة الآمن',
    titleEn: 'Safe Family Community',
    descAr: 'منتدى تفاعلي بمشاركة مجهولة ورقابة وضوابط ثابتة',
    descEn: 'Anonymous-friendly moderated family forum',
    icon: MessageSquare,
    sceneGroup: 4
  },
  {
    tabId: 'mental-health',
    titleAr: 'برامج الدعم النفسي',
    titleEn: 'Mental Wellness Programs',
    descAr: 'مقاييس سكينة وبرامج دعم نفسي مجانية رسمية',
    descEn: 'Self-checks & official free mental health portals',
    icon: Brain,
    sceneGroup: 4
  },
  {
    tabId: 'counseling',
    titleAr: 'حجز استشارة أسرية',
    titleEn: 'Book Family Consultation',
    descAr: 'جلسات خاصة مع مستشاري ميثاق المعتمدين',
    descEn: 'Private 1-on-1 human specialist booking',
    icon: UserCheck,
    sceneGroup: 4
  },
  {
    tabId: 'parenting',
    titleAr: 'دليل التربية الإيجابية',
    titleEn: 'Positive Parenting Guide',
    descAr: 'أدلة عملية لفهم الأطفال والمراهقين بحزم لطيف',
    descEn: 'Practical child & teen upbringing plans',
    icon: Users,
    sceneGroup: 4
  },
  // Scene 6 (37.8s - 48.3s): Marital harmony, dialogue analyzer, couples mode & goals
  {
    tabId: 'marriage',
    titleAr: 'استشارات العلاقات الزوجية',
    titleEn: 'Marital Counseling',
    descAr: 'مبادئ تجديد المودة وحل الخلافات اليومية',
    descEn: 'Renewing affection & resolving daily tension',
    icon: Heart,
    sceneGroup: 5
  },
  {
    tabId: 'relationship-analysis',
    titleAr: 'تحليل الحوارات الزوجية',
    titleEn: 'Dialogue & Tone Analyzer',
    descAr: 'كشف سوء الفهم واقتراح صياغة ألطف',
    descEn: 'Spot tension and get warmer phrasing',
    icon: Sparkles,
    sceneGroup: 5
  },
  {
    tabId: 'couples-mode',
    titleAr: 'نمط الشريكين المشترك',
    titleEn: 'Couples Mode',
    descAr: 'مساحة تفاهم وميثاق بين الزوجين',
    descEn: 'Shared partner harmony workspace',
    icon: HeartHandshake,
    sceneGroup: 5
  },
  {
    tabId: 'goals',
    titleAr: 'تحديات الأهداف والأسرة',
    titleEn: 'Family Goals & Timeline',
    descAr: 'تحديات أسبوعية وبناء عادات بيت مستقر',
    descEn: 'Weekly goals & private family milestones',
    icon: Target,
    sceneGroup: 5
  }
];

interface ReelScene {
  id: string;
  start: number;
  end: number;
  tagAr: string;
  tagEn: string;
  headlineAr: string;
  headlineEn: string;
  subtitleAr: string;
  subtitleEn: string;
  accent: string;
}

const REEL_SCENES: ReelScene[] = [
  {
    id: 'marital',
    start: 0,
    end: 8.3,
    tagAr: '01 / 06 • العلاقات الزوجية',
    tagEn: '01 / 06 • Marital Harmony',
    headlineAr: 'سواء كنتِ تواجهين مشكلة عاطفية، أو كنتَ تواجه فتوراً أو خلافاً',
    headlineEn: 'Whether facing emotional distance or recurring marital friction',
    subtitleAr: 'خلافات الزوجين وتحديات المشاعر اليومية تحتاج لمن ينصت بهدوء قبل أن تكبر الفجوة.',
    subtitleEn: 'Couple misunderstandings deserve a calm, compassionate space before distance grows.',
    accent: 'from-rose-400/25 via-[#C89B3C]/15 to-emerald-400/10'
  },
  {
    id: 'parenting',
    start: 8.3,
    end: 13.6,
    tagAr: '02 / 06 • فهم الأبناء',
    tagEn: '02 / 06 • Parenting & Youth',
    headlineAr: 'أو كنتما بحاجة إلى من يساعدكما في فهم أبنائكما وحسن تربيتهم',
    headlineEn: 'Or seeking support to understand and raise your children wisely',
    subtitleAr: 'إرشاد تربوي عملي للتعامل مع عناد الأطفال والمراهقين بحزم لطيف ومودة.',
    subtitleEn: 'Practical guidance for handling child behavior and teen challenges with warmth.',
    accent: 'from-emerald-400/25 via-teal-400/15 to-amber-300/10'
  },
  {
    id: 'wellness',
    start: 13.6,
    end: 20.0,
    tagAr: '03 / 06 • السكينة النفسية',
    tagEn: '03 / 06 • Emotional Balance',
    headlineAr: 'أو كان أحدكما يعاني من ضغوط نفسية تؤثر على استقرار أسرته',
    headlineEn: 'Or carrying emotional stress that weighs on your family stability',
    subtitleAr: 'مساحة آمنة لتهدئة القلق والاحتراق النفسي واستعادة التوازن داخل البيت.',
    subtitleEn: 'A safe space to ease stress, regulate emotions, and restore calm at home.',
    accent: 'from-cyan-400/25 via-blue-400/15 to-emerald-400/10'
  },
  {
    id: 'mithaq-help',
    start: 20.0,
    end: 25.8,
    tagAr: '04 / 06 • الاختبارات، الأكاديمية والمكتبات',
    tagEn: '04 / 06 • Assessments, Academy & Libraries',
    headlineAr: 'فميثاق هنا ليمدّ لكما يد العون بهذه الخدمات المباشرة:',
    headlineEn: 'Mithaq lends a helping hand with these direct services:',
    subtitleAr: 'اختبار لغات الحب الخمس، دورات الأكاديمية المجانية، المكتبة الصوتية والبودكاست، ومكتبة المقالات والكتب.',
    subtitleEn: '5 Love Languages Quiz, free Academy courses, Audio & Podcast library, and Articles & Books library.',
    accent: 'from-[#C89B3C]/30 via-amber-400/15 to-emerald-400/15'
  },
  {
    id: 'free-access',
    start: 25.8,
    end: 36.2,
    tagAr: '05 / 06 • مجتمع الأسرة، الدعم النفسي والتربية (مجانية 100%)',
    tagEn: '05 / 06 • Safe Community, Mental Support & Counseling (100% Free)',
    headlineAr: 'جميع خدماته مجانية بالكامل — لأن الحفاظ على الأسرة حق للجميع:',
    headlineEn: 'All tools are 100% free — because family stability is everyone’s right:',
    subtitleAr: 'مجتمع الأسرة الآمن بمشاركة مجهولة، برامج الدعم النفسي، حجز الاستشارات، ودليل التربية الإيجابية.',
    subtitleEn: 'Anonymous Safe Family Community, official mental wellness programs, consultation booking & parenting guide.',
    accent: 'from-emerald-400/30 via-[#C89B3C]/20 to-teal-500/15'
  },
  {
    id: 'protect-homes',
    start: 36.2,
    end: TOTAL_DURATION_SEC,
    tagAr: '06 / 06 • حماية البيوت وبناء الأجيال',
    tagEn: '06 / 06 • Protecting Homes & Future Generations',
    headlineAr: 'نحمي البيوت ونبني أجيالاً تنشأ في أمان عبر منظومة متكاملة:',
    headlineEn: 'Protecting homes and nurturing safe generations with a complete ecosystem:',
    subtitleAr: 'استشارات العلاقات الزوجية، تحليل الحوارات، نمط الشريكين المشترك، وتحديات الأهداف الأسرية.',
    subtitleEn: 'Marital counseling, dialogue analysis, Couples Mode, and family goal challenges.',
    accent: 'from-amber-400/30 via-emerald-400/20 to-[#0F5C5A]/25'
  }
];

export const MithaqIntroReel: React.FC<MithaqIntroReelProps> = ({
  onStartAction,
  onNavigateToTab
}) => {
  const { isAr, tx } = useLanguage();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TOTAL_DURATION_SEC);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [autoplayBlockedSound, setAutoplayBlockedSound] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.muted = false;

    const tryAutoplay = async () => {
      try {
        await audio.play();
        setIsPlaying(true);
        setIsMuted(false);
        setAutoplayBlockedSound(false);
      } catch {
        audio.muted = true;
        setIsMuted(true);
        setAutoplayBlockedSound(true);
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    };

    tryAutoplay();
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      const audio = audioRef.current;
      if (audio && !audio.paused && !Number.isNaN(audio.currentTime)) {
        setCurrentTime(audio.currentTime);
        if (audio.duration && !Number.isNaN(audio.duration) && Number.isFinite(audio.duration)) {
          setDuration(audio.duration);
        }
      } else {
        setCurrentTime((prev) => (prev + 0.08 >= duration ? 0 : prev + 0.08));
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [isPlaying, duration]);

  const activeSceneIndex = Math.max(
    0,
    REEL_SCENES.findIndex((s) => currentTime >= s.start && currentTime < s.end)
  );
  const resolvedIndex = activeSceneIndex === -1 ? REEL_SCENES.length - 1 : activeSceneIndex;
  const activeScene = REEL_SCENES[resolvedIndex];

  const sceneServices = PLATFORM_SERVICES.filter((s) => s.sceneGroup === resolvedIndex);

  // Sync individual service spotlight within Scenes 4..6 to the intro audio timeline
  const activeSpotlightTabId = (() => {
    if (currentTime >= 20.0 && currentTime < 21.5) return 'tests';
    if (currentTime >= 21.5 && currentTime < 23.0) return 'academy';
    if (currentTime >= 23.0 && currentTime < 24.4) return 'audio-library';
    if (currentTime >= 24.4 && currentTime < 25.8) return 'articles';
    if (currentTime >= 25.8 && currentTime < 28.3) return 'community';
    if (currentTime >= 28.3 && currentTime < 30.9) return 'mental-health';
    if (currentTime >= 30.9 && currentTime < 33.5) return 'counseling';
    if (currentTime >= 33.5 && currentTime < 36.2) return 'parenting';
    if (currentTime >= 36.2 && currentTime < 38.6) return 'marriage';
    if (currentTime >= 38.6 && currentTime < 41.1) return 'relationship-analysis';
    if (currentTime >= 41.1 && currentTime < 43.6) return 'couples-mode';
    if (currentTime >= 43.6) return 'goals';
    return null;
  })();

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) {
      setIsPlaying((p) => !p);
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(true);
      }
    }
  };

  const handleToggleMute = async () => {
    const audio = audioRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setAutoplayBlockedSound(false);
    if (audio) {
      audio.muted = nextMuted;
      if (!nextMuted && audio.paused) {
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          // ignore
        }
      }
    }
  };

  const handleSelectScene = async (idx: number) => {
    const targetTime = REEL_SCENES[idx].start;
    setCurrentTime(targetTime);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = targetTime;
      if (audio.paused) {
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          // ignore
        }
      }
    }
  };

  const handleRestart = async () => {
    setCurrentTime(0);
    setIsPlaying(true);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      try {
        await audio.play();
      } catch {
        // ignore
      }
    }
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const eqHeights = [35, 65, 90, 50, 80, 100, 60, 85, 45, 75, 95, 55, 70, 40];

  return (
    <div className="max-w-5xl mx-auto px-4 space-y-5">
      <audio
        ref={audioRef}
        src={INTRO_AUDIO_SRC}
        preload="auto"
        playsInline
      />

      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] border border-[#C89B3C]/45 shadow-2xl">
        {/* Ambient cinema glow */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br ${activeScene.accent} blur-3xl pointer-events-none`}
        />
        <motion.div
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.25, 0.45, 0.25] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#C89B3C]/15 blur-3xl pointer-events-none"
        />

        {/* Top 6-Segment Cinema Progress Bar */}
        <div className="relative z-20 px-4 sm:px-6 pt-4 flex items-center gap-1.5" dir="ltr">
          {REEL_SCENES.map((sc, idx) => {
            const segLen = Math.max(0.1, sc.end - sc.start);
            const fillPct =
              currentTime >= sc.end
                ? 100
                : currentTime <= sc.start
                  ? 0
                  : ((currentTime - sc.start) / segLen) * 100;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScene(idx)}
                aria-label={`Scene ${idx + 1}`}
                className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden hover:h-2 transition-all cursor-pointer"
              >
                <div
                  className="h-full bg-gradient-to-r from-[#C89B3C] to-amber-300 rounded-full transition-[width] duration-100"
                  style={{ width: `${fillPct}%` }}
                />
              </button>
            );
          })}
        </div>

        {/* Cinema Header */}
        <div className="relative z-20 px-5 sm:px-7 pt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('ميثاق', 'Mithaq')}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover border border-[#C89B3C]/60 shadow-sm"
            />
            <div>
              <span className="text-xs font-black text-white block leading-none">
                {tx('مقدمة ميثاق الصوتية ودليل الخدمات', 'Mithaq Introduction & Services Guide')}
              </span>
              <span className="text-[10px] text-emerald-200/80 font-semibold">
                {tx('العهد الصادق لحماية الأسرة — جميع الخدمات مجانية 100%', 'Sincere Covenant to Protect Every Family — 100% Free')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Audio Reactive Waveform Indicator */}
            {isPlaying && !isMuted && (
              <div
                className="hidden sm:flex items-end gap-0.5 h-5 px-2.5 py-1 rounded-full bg-white/10 border border-[#C89B3C]/35"
                title={tx('مقدمة ميثاق الصوتية تعمل', 'Mithaq Audio Playing')}
              >
                {eqHeights.map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ height: ['25%', `${h}%`, '30%'] }}
                    transition={{
                      duration: 0.65 + (i % 4) * 0.14,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: i * 0.05
                    }}
                    className="w-0.5 rounded-full bg-gradient-to-t from-[#C89B3C] to-amber-200"
                  />
                ))}
              </div>
            )}

            {autoplayBlockedSound && isMuted && (
              <button
                type="button"
                onClick={handleToggleMute}
                className="px-3 py-1 rounded-full bg-[#C89B3C] text-slate-950 text-[10px] font-black flex items-center gap-1.5 shadow-lg animate-pulse hover:bg-amber-300 transition"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{tx('اضغط لسماع الصوت', 'Tap for Sound')}</span>
              </button>
            )}
            <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-black text-[#E8C56E] backdrop-blur-sm">
              {isAr ? activeScene.tagAr : activeScene.tagEn}
            </span>
          </div>
        </div>

        {/* Animated Stage */}
        <div className="relative z-10 px-5 sm:px-10 py-6 sm:py-8 min-h-[250px] sm:min-h-[265px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScene.id}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.985 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            >
              <div className={`md:col-span-7 space-y-3 ${isAr ? 'text-right' : 'text-left'}`}>
                <motion.h2
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05, duration: 0.35 }}
                  className="text-xl sm:text-3xl font-black text-white leading-snug tracking-tight"
                >
                  {isAr ? activeScene.headlineAr : activeScene.headlineEn}
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.35 }}
                  className="text-sm sm:text-base text-emerald-50/90 leading-relaxed font-medium"
                >
                  {isAr ? activeScene.subtitleAr : activeScene.subtitleEn}
                </motion.p>

                {(resolvedIndex === 3 || resolvedIndex === 5) && onStartAction && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="pt-1"
                  >
                    <button
                      type="button"
                      onClick={onStartAction}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#C89B3C] hover:bg-[#d8ad4d] text-slate-950 font-black text-xs sm:text-sm shadow-lg transition"
                    >
                      <span>{tx('ابدأ استشارتك المجانية الآن', 'Start Your Free Session Now')}</span>
                      {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                    </button>
                  </motion.div>
                )}
              </div>

              {/* Synced Visual Stage — Scenes 1..3 thematic icons, Scenes 4..6 live Website Service Title Cards */}
              <div className="md:col-span-5 flex items-center justify-center">
                {resolvedIndex === 0 && (
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-0 rounded-full border-2 border-dashed border-[#C89B3C]/45"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.07, 1] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-28 h-28 rounded-3xl bg-white/10 backdrop-blur-md border border-[#C89B3C]/60 flex flex-col items-center justify-center gap-1.5 shadow-2xl"
                    >
                      <HeartHandshake className="w-11 h-11 text-[#E8C56E]" />
                      <span className="text-[11px] font-black text-white">
                        {tx('المودة والوفاق الزوجي', 'Marital Harmony')}
                      </span>
                    </motion.div>
                  </div>
                )}

                {resolvedIndex === 1 && (
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-32 h-32 rounded-3xl bg-white/10 backdrop-blur-md border border-emerald-300/50 flex flex-col items-center justify-center gap-2 shadow-2xl"
                    >
                      <Users className="w-11 h-11 text-emerald-300" />
                      <span className="text-[11px] font-black text-white text-center px-2">
                        {tx('فهم الأبناء وتربيتهم', 'Positive Parenting')}
                      </span>
                    </motion.div>
                  </div>
                )}

                {resolvedIndex === 2 && (
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [0.92, 1.2, 0.92], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute w-36 h-36 rounded-full bg-cyan-400/20"
                    />
                    <div className="relative w-32 h-32 rounded-3xl bg-white/10 backdrop-blur-md border border-cyan-300/45 flex flex-col items-center justify-center gap-2 shadow-2xl">
                      <Brain className="w-11 h-11 text-cyan-200" />
                      <span className="text-[11px] font-black text-white text-center px-2">
                        {tx('تهدئة الضغوط والسكينة', 'Calm & Balance')}
                      </span>
                    </div>
                  </div>
                )}

                {sceneServices.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                    {sceneServices.map((srv, i) => {
                      const SrvIcon = srv.icon;
                      const isSpotlight = activeSpotlightTabId === srv.tabId;
                      return (
                        <motion.button
                          key={srv.tabId}
                          type="button"
                          onClick={() => (onNavigateToTab ? onNavigateToTab(srv.tabId) : onStartAction?.())}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            scale: isSpotlight ? 1.035 : 1
                          }}
                          transition={{ delay: i * 0.08, duration: 0.3 }}
                          className={`p-3 rounded-2xl backdrop-blur-md flex items-start gap-2.5 transition group ${
                            isAr ? 'text-right' : 'text-left'
                          } ${
                            isSpotlight
                              ? 'bg-[#0F5C5A] border-2 border-[#F5D06B] shadow-[0_0_24px_rgba(245,208,107,0.28)]'
                              : 'bg-[#0B1A19]/90 hover:bg-[#0F5C5A] border border-[#C89B3C]/50 shadow-lg'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                              isSpotlight ? 'bg-[#F5D06B] text-slate-950' : 'bg-[#C89B3C]/20 text-[#E8C56E]'
                            }`}
                          >
                            <SrvIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-black text-[#F5D06B] block leading-snug group-hover:text-amber-200 transition">
                              {isAr ? srv.titleAr : srv.titleEn}
                            </span>
                            <span className="text-[11px] text-white/90 block leading-tight mt-0.5">
                              {isAr ? srv.descAr : srv.descEn}
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Complete Available Website Services Index inside Reel Card */}
        <div className="relative z-20 px-5 sm:px-7 py-4 bg-[#071D1C] border-t border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E8C56E]" />
              <span className="text-xs font-black text-white">
                {tx('عناوين الخدمات المتاحة في الموقع بالتسلسل (جميعها مجانية 100%):', 'Sequential Platform Services Directory (100% Free):')}
              </span>
            </div>
            <span className="text-[10px] font-bold text-white/80">
              {tx('اضغط على أي خدمة لفتحها فوراً', 'Click any service to open it right away')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {PLATFORM_SERVICES.map((srv, idx) => {
              const SrvIcon = srv.icon;
              const isSpotlight = activeSpotlightTabId === srv.tabId;
              const isHighlighted = resolvedIndex === srv.sceneGroup;
              return (
                <button
                  key={srv.tabId}
                  type="button"
                  onClick={() => (onNavigateToTab ? onNavigateToTab(srv.tabId) : onStartAction?.())}
                  className={`px-3 py-2.5 rounded-xl border transition flex items-center gap-2 ${
                    isAr ? 'text-right' : 'text-left'
                  } ${
                    isSpotlight
                      ? 'bg-[#0F5C5A] border-[#F5D06B] ring-1 ring-[#F5D06B]/60 text-white shadow-[0_0_16px_rgba(245,208,107,0.22)] scale-[1.02]'
                      : isHighlighted
                        ? 'bg-[#0F5C5A]/80 border-[#C89B3C] text-white shadow-md'
                        : 'bg-[#0B1A19] hover:bg-[#0F5C5A]/80 border-white/15 text-white'
                  }`}
                >
                  <span className="text-xs font-black text-[#F5D06B] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <SrvIcon
                    className={`w-4 h-4 shrink-0 ${
                      isSpotlight || isHighlighted ? 'text-[#F5D06B]' : 'text-[#E8C56E]'
                    }`}
                  />
                  <span className="text-xs sm:text-[13px] font-black text-[#F5D06B] truncate">
                    {isAr ? srv.titleAr : srv.titleEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cinema Controls Bar */}
        <div className="relative z-20 px-5 sm:px-7 py-3 bg-black/35 backdrop-blur-md border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              title={isPlaying ? tx('إيقاف مؤقت', 'Pause') : tx('تشغيل', 'Play')}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              title={tx('إعادة من البداية', 'Replay')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition ${
                isMuted
                  ? 'bg-white/10 text-emerald-100 hover:bg-white/20'
                  : 'bg-[#C89B3C] text-slate-950'
              }`}
              title={isMuted ? tx('تشغيل الصوت', 'Unmute Audio') : tx('كتم الصوت', 'Mute Audio')}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isMuted ? tx('تشغيل الصوت', 'Sound On') : tx('الصوت يعمل', 'Sound Playing')}</span>
            </button>

            <span className="text-[11px] font-mono text-emerald-100/80 px-2" dir="ltr">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {REEL_SCENES.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScene(idx)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition ${
                  resolvedIndex === idx
                    ? 'bg-[#C89B3C] text-slate-950 shadow-sm'
                    : 'bg-white/10 text-white/75 hover:bg-white/20'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
