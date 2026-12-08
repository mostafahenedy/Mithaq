import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Play,
  Pause,
  HeartHandshake,
  Smile,
  Frown,
  Meh,
  Zap,
  ShieldCheck,
  Activity,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const MentalHealthModule: React.FC = () => {
  const { isAr, tx } = useLanguage();
  const [selectedMood, setSelectedMood] = useState<string>('calm');
  const [moodLogged, setMoodLogged] = useState(false);

  // Guided Breathing Exercise State (4-7-8 Breathing Technique)
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathingPhase, setBreathingPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [phaseTimer, setPhaseTimer] = useState(4);
  const [totalCycles, setTotalCycles] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const playCalmTone = (frequency: number, duration: number) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

      gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.15, audioCtx.currentTime + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Audio context fallback
    }
  };

  useEffect(() => {
    let interval: any;
    if (isBreathingActive) {
      interval = setInterval(() => {
        setPhaseTimer((prev) => {
          if (prev > 1) return prev - 1;

          if (breathingPhase === 'inhale') {
            setBreathingPhase('hold');
            playCalmTone(220, 7);
            return 7;
          } else if (breathingPhase === 'hold') {
            setBreathingPhase('exhale');
            playCalmTone(174, 8);
            return 8;
          } else {
            setBreathingPhase('inhale');
            setTotalCycles((c) => c + 1);
            playCalmTone(285, 4);
            return 4;
          }
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isBreathingActive, breathingPhase, soundEnabled]);

  const handleStartBreathing = () => {
    setIsBreathingActive(true);
    setBreathingPhase('inhale');
    setPhaseTimer(4);
    playCalmTone(285, 4);
  };

  const handleStopBreathing = () => {
    setIsBreathingActive(false);
    setBreathingPhase('inhale');
    setPhaseTimer(4);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0F5C5A] text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="text-[11px] bg-[#C89B3C] text-slate-900 font-extrabold px-3 py-1 rounded-full">
            {tx('الصحة النفسية والسكينة الأسرية', 'Mental Wellness & Family Serenity')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {tx('واحة السلام والتعافي الذاتي', 'Oasis of Peace & Emotional Recovery')}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
            {tx(
              'تمارين التنفس الموجه، مقاييس إدارة القلق والاحتراق النفسي، ومساندة متكاملة للحد من التوتر اليومي واستعادة التوازن الوجداني.',
              'Guided breathing exercises, burnout & anxiety self-checks, and calming tools to ease daily pressure and restore emotional balance.'
            )}
          </p>
        </div>

        <div className="w-full md:w-auto flex justify-center">
          <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 animate-pulse">
            <Sparkles className="w-10 h-10 text-[#C89B3C]" />
          </div>
        </div>
      </div>

      {/* Daily Mood Tracker */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {tx('سجل حالتك الشعورية والوجدانية اليوم', 'Log Your Emotional State Today')}
            </h3>
            <p className="text-xs text-slate-500">
              {tx(
                'متابعة مشاعرك تساعدك ومستشارك في فهم محفزات الهدوء والضغط النفسي.',
                'Tracking your mood helps you and your counselor spot triggers of calm and emotional stress.'
              )}
            </p>
          </div>
          {moodLogged && (
            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-500/20">
              ✓ {tx('تم تسجيل شعورك بنجاح', 'Mood logged successfully')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          {[
            { id: 'happy', label: tx('سعيد ومستقر', 'Happy & Grounded'), icon: Smile, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30' },
            { id: 'calm', label: tx('هادئ ومطمئن', 'Calm & Reassured'), icon: HeartHandshake, color: 'text-[#0F5C5A] bg-[#0F5C5A]/10' },
            { id: 'neutral', label: tx('متوسط الحماس', 'Neutral / Steady'), icon: Meh, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/30' },
            { id: 'anxious', label: tx('قلق ومشتت', 'Anxious / Distracted'), icon: Zap, color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/30' },
            { id: 'exhausted', label: tx('مجهد ومنهك', 'Drained / Exhausted'), icon: Frown, color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/30' },
          ].map((m) => {
            const Icon = m.icon;
            const isSelected = selectedMood === m.id;
            return (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedMood(m.id);
                  setMoodLogged(true);
                }}
                className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-2 transition ${
                  isSelected
                    ? 'border-[#0F5C5A] ring-2 ring-[#0F5C5A]/30 font-bold'
                    : 'border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100'
                } ${m.color}`}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Guided Breathing Studio */}
      <div className="bg-gradient-to-b from-[#0B1A19] to-[#0F5C5A] text-white rounded-3xl p-8 shadow-2xl border border-[#C89B3C]/30 text-center space-y-6 relative overflow-hidden">
        <div className="absolute top-6 end-6">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition text-white"
            title={tx('الصوت الاسترخائي', 'Calming Ambient Sound')}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-[#C89B3C]" /> : <VolumeX className="w-5 h-5 text-white/50" />}
          </button>
        </div>

        <div className="max-w-md mx-auto space-y-2">
          <span className="text-xs text-[#C89B3C] font-extrabold tracking-widest uppercase">
            {tx('تقنية التنفس الآمن (4 - 7 - 8)', 'Guided Breathing Technique (4 - 7 - 8)')}
          </span>
          <h3 className="text-2xl font-black">
            {tx('جلسة الهدوء والتنفس الأسري العميق', 'Deep Family Calm & Breathing Session')}
          </h3>
          <p className="text-xs text-emerald-100 leading-relaxed">
            {tx(
              'ممارسة مثبتة علمياً لتهدئة الجهاز العصبي، خفض معدل ضربات القلب، والتخلص السريع من توتر النقاشات الشديدة.',
              'Scientifically proven to calm the nervous system, lower heart rate, and quickly release tension after heated discussions.'
            )}
          </p>
        </div>

        <div className="py-8 flex flex-col items-center justify-center relative">
          <div
            className={`w-48 h-48 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center transition-all duration-1000 border-4 shadow-2xl relative px-4 ${
              breathingPhase === 'inhale'
                ? 'scale-110 bg-gradient-to-br from-[#0F5C5A] to-[#157A77] border-[#C89B3C] shadow-[#C89B3C]/30'
                : breathingPhase === 'hold'
                ? 'scale-105 bg-[#0B1A19] border-emerald-400 shadow-emerald-500/30'
                : 'scale-90 bg-slate-900 border-rose-400 shadow-rose-500/20'
            }`}
          >
            <span className="text-4xl font-black text-[#C89B3C]">{phaseTimer}</span>
            <span className="text-sm font-bold mt-1 text-white">
              {breathingPhase === 'inhale' && tx('خذ شهيقاً عميقاً من الأنف...', 'Inhale deeply through your nose...')}
              {breathingPhase === 'hold' && tx('احتبس أنفاسك بهدوء...', 'Hold your breath gently...')}
              {breathingPhase === 'exhale' && tx('أخرج الزفير ببطء شديد...', 'Exhale slowly and smoothly...')}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          {!isBreathingActive ? (
            <button
              onClick={handleStartBreathing}
              className="px-8 py-3.5 rounded-2xl bg-[#C89B3C] text-slate-900 font-extrabold text-sm hover:bg-[#E5BE6A] transition shadow-lg flex items-center gap-2 transform hover:-translate-y-0.5"
            >
              <Play className="w-5 h-5 fill-slate-900" />
              <span>{tx('ابدأ تمرين التنفس الآن', 'Start Breathing Exercise')}</span>
            </button>
          ) : (
            <button
              onClick={handleStopBreathing}
              className="px-8 py-3.5 rounded-2xl bg-rose-600 text-white font-extrabold text-sm hover:bg-rose-700 transition shadow-lg flex items-center gap-2"
            >
              <Pause className="w-5 h-5" />
              <span>
                {tx(`إيقاف المؤقت (${totalCycles} دورات مكتملة)`, `Stop Timer (${totalCycles} cycles completed)`)}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Mental Health Assessments Cards */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
          {tx('مقاييس الفحص الذاتي والدعم النفسي', 'Self-Check Scales & Psychological Support')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('مقياس الاحتراق النفسي والأسري', 'Family Burnout Assessment')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'تقييم مستوى الإجهاد العاطفي الناتج عن أعباء الرعاية والمسؤوليات اليومية.',
                'Evaluate emotional exhaustion caused by caregiving load and daily household responsibilities.'
              )}
            </p>
            <button className="text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] flex items-center gap-1 hover:underline pt-2">
              <span>{tx('بدء التقييم المكون من 6 أسئلة', 'Start 6-Question Check')}</span> {isAr ? '←' : '→'}
            </button>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('مقياس إدارة القلق والضغوط', 'Anxiety & Stress Management Scale')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'قياس قدرتك على امتصاص الصدمات والمواقف المفاجئة بحكمة ومرونة.',
                'Measure your resilience and ability to navigate sudden challenges calmly.'
              )}
            </p>
            <button className="text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] flex items-center gap-1 hover:underline pt-2">
              <span>{tx('بدء التقييم المكون من 5 أسئلة', 'Start 5-Question Check')}</span> {isAr ? '←' : '→'}
            </button>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {tx('مقياس الذكاء العاطفي الأسري', 'Family Emotional Intelligence Scale')}
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              {tx(
                'فهم مشاعر الآخرين واستثمار العاطفة الإيجابية لتعميق الترابط البيتي.',
                "Understand loved ones' feelings and channel positive empathy to deepen household bonding."
              )}
            </p>
            <button className="text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] flex items-center gap-1 hover:underline pt-2">
              <span>{tx('بدء التقييم المكون من 8 أسئلة', 'Start 8-Question Check')}</span> {isAr ? '←' : '→'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
