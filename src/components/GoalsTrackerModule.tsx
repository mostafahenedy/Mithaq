import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FamilyGoal, User } from '../types';
import { MOCK_DAILY_ADVICE } from '../data/platformCatalog';
import { useLanguage } from '../contexts/LanguageContext';

interface GoalsTrackerModuleProps {
  user: User;
}

export const GoalsTrackerModule: React.FC<GoalsTrackerModuleProps> = ({ user }) => {
  const { isAr, tx } = useLanguage();
  const [goals, setGoals] = useState<FamilyGoal[]>(user.goals);
  const [challengeDone, setChallengeDone] = useState(false);

  const toggleGoalDone = (id: string) => {
    setGoals(
      goals.map((g) => {
        if (g.id === id) {
          const nextIsDone = !g.isDoneToday;
          return {
            ...g,
            isDoneToday: nextIsDone,
            completedDays: nextIsDone
              ? Math.min(g.targetDays, g.completedDays + 1)
              : Math.max(0, g.completedDays - 1),
          };
        }
        return g;
      })
    );
  };

  return (
    <div className="space-y-8">
      {/* Daily Content Banner: Verse & Advice of the Day */}
      <div className="bg-gradient-to-br from-[#0F5C5A] to-[#0B1A19] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#C89B3C]/30 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold bg-[#C89B3C] text-slate-900 px-3 py-1 rounded-full uppercase tracking-wider">
            {tx('محتوى السكينة اليومي', 'Daily Serenity Reflection')}
          </span>
          <span className="text-xs text-emerald-200 font-bold">
            {tx(`سلسلة المودة والرحمة • اليوم ${user.streakDays}`, `Harmony Streak • Day ${user.streakDays}`)}
          </span>
        </div>

        <div className="space-y-4 max-w-2xl">
          <blockquote className="text-base sm:text-lg font-bold text-[#C89B3C] italic leading-relaxed">
            {isAr
              ? MOCK_DAILY_ADVICE.verseAr
              : '"And among His signs is that He created for you mates from among yourselves, that you may dwell in tranquility with them, and He has put love and mercy between your hearts."'}
          </blockquote>
          <p className="text-xs text-slate-300 font-semibold">
            {isAr ? MOCK_DAILY_ADVICE.verseRef : 'Surah Ar-Rum (30:21)'}
          </p>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs sm:text-sm text-emerald-100 leading-relaxed font-medium">
            <span className="font-bold text-[#C89B3C] block mb-1">
              💡 {isAr ? MOCK_DAILY_ADVICE.adviceTitle : 'Art of Gentle Listening at Home'}:
            </span>
            {isAr
              ? MOCK_DAILY_ADVICE.adviceBody
              : 'Give your spouse and children 10 uninterrupted minutes without phones today—true presence is the strongest expression of love.'}
          </div>
        </div>

        {/* Daily Family Challenge Box */}
        <div className="p-4 rounded-2xl bg-[#C89B3C]/20 border border-[#C89B3C]/40 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-[#C89B3C] uppercase">
              {tx('تحدي اليوم الأسري:', "Today's Family Challenge:")}
            </span>
            <p className="text-xs sm:text-sm font-bold text-white">
              {isAr
                ? MOCK_DAILY_ADVICE.dailyChallenge
                : 'Send one heartfelt appreciation message to your partner or child right now.'}
            </p>
          </div>
          <button
            onClick={() => setChallengeDone(!challengeDone)}
            className={`px-4 py-2 rounded-xl font-extrabold text-xs shrink-0 transition ${
              challengeDone
                ? 'bg-emerald-500 text-white'
                : 'bg-[#C89B3C] text-slate-900 hover:bg-[#E5BE6A]'
            }`}
          >
            {challengeDone ? tx('✓ تم الإنجاز بنجاح!', '✓ Challenge Completed!') : tx('تم إنجاز التحدي 🎉', 'Mark Done 🎉')}
          </button>
        </div>
      </div>

      {/* Goals & Habits Tracker Grid */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {tx('جدول العادات والأهداف الأسرية الأسبوعي', 'Weekly Family Habits & Goals Tracker')}
            </h3>
            <p className="text-xs text-slate-500">
              {tx(
                'الاستمرار اليومي البسيط يولد التحول الكبير في علاقات البيت.',
                'Small daily commitments spark meaningful transformation in household relationships.'
              )}
            </p>
          </div>
          <span className="text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] bg-[#0F5C5A]/10 px-3 py-1 rounded-full">
            {tx(`🔥 سلسلة الأيام المتتالية: ${user.streakDays} يوم`, `🔥 Current Streak: ${user.streakDays} days`)}
          </span>
        </div>

        <div className="space-y-3">
          {goals.map((g) => (
            <div
              key={g.id}
              className={`p-4 rounded-2xl border transition flex items-center justify-between gap-4 ${
                g.isDoneToday
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleGoalDone(g.id)}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition border shrink-0 ${
                    g.isDoneToday
                      ? 'bg-[#0F5C5A] border-[#0F5C5A] text-white'
                      : 'border-slate-300 dark:border-slate-700 hover:border-[#0F5C5A]'
                  }`}
                >
                  {g.isDoneToday && <CheckCircle2 className="w-4 h-4 text-[#C89B3C]" />}
                </button>

                <div>
                  <h4
                    className={`font-bold text-xs sm:text-sm ${
                      g.isDoneToday ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {g.title}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {tx(
                      `إنجاز ${g.completedDays} من ${g.targetDays} أيام هذا الأسبوع`,
                      `Completed ${g.completedDays} of ${g.targetDays} days this week`
                    )}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-28 hidden sm:block">
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#0F5C5A] dark:bg-[#C89B3C] h-full transition-all duration-500"
                    style={{ width: `${(g.completedDays / g.targetDays) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
