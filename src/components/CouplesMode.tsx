import React, { useState } from 'react';
import { Heart, Copy, Check, Sparkles, TrendingUp, Award } from 'lucide-react';
import { MOCK_COUPLES_ASSESSMENT } from '../data/platformCatalog';
import { User } from '../types';
import { PaywallGate } from './PaywallGate';
import { useLanguage } from '../contexts/LanguageContext';

interface CouplesModeProps {
  user: User;
  onUpgradeClick: () => void;
}

export function CouplesMode({ user, onUpgradeClick }: CouplesModeProps) {
  const { isAr, tx } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [assessment] = useState(MOCK_COUPLES_ASSESSMENT);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(assessment.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const spouseDisplayName = isAr ? assessment.spouseName : 'Sarah (Partner)';
  const strengthsList = isAr
    ? assessment.strengths
    : [
        'Shared commitment to family stability and children’s emotional security',
        'Mutual respect during calm disagreements and family planning',
        'Strong alignment on core family values and long-term goals',
      ];
  const weaknessesList = isAr
    ? assessment.weaknesses
    : [
        'Daily work stress sometimes limits uninterrupted quality evening time',
        'Different expectations around spontaneous vs. scheduled discussions',
      ];
  const improvementList = isAr
    ? assessment.improvementPlan
    : [
        'Schedule a 20-minute distraction-free couple check-in every Thursday evening',
        'Share one specific appreciation phrase each day using your partner’s love language',
        'Agree on a calm pause phrase whenever either partner feels overwhelmed',
      ];

  return (
    <PaywallGate
      user={user}
      requiredTier="plus"
      featureTitle={tx(
        'نمط الشريكين والميثاق الزوجي الموحد (Plus)',
        'Couples Mode & Shared Family Charter (Plus)'
      )}
      featureDescription={tx(
        'اربط حسابك مع شريك حياتك لقياس نسبة التوافق، مقارنة لغات الحب، وبناء خطة حوار زوجي هادئة بإشراف مستشارك الذكي.',
        'Link accounts with your spouse to measure compatibility, compare love languages, and build a calm communication plan guided by Your Smart Advisor.'
      )}
      benefits={
        isAr
          ? [
              'ربط حساب الشريك برمز دعوة خاص وسري',
              'مؤشرات التوافق والتواصل اليومي المشترك',
              'تحليل نقاط القوة ومناطق النمو الزوجي',
              'خطة تحسين عملية مخصصة للزوجين',
            ]
          : [
              'Private & encrypted invite code to link your spouse',
              'Shared daily compatibility & communication index',
              'Analysis of relationship strengths & growth areas',
              'Practical personalized improvement roadmap for both partners',
            ]
      }
      onUpgradeClick={onUpgradeClick}
    >
      <div className="max-w-4xl mx-auto space-y-6 py-4 px-2 sm:px-4">
        {/* Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-600 to-rose-600 text-white shadow-xl space-y-3 relative overflow-hidden">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-100 text-xs font-bold backdrop-blur-md">
            <Heart className="w-3.5 h-3.5 text-rose-200" />
            <span>{tx('خاص بالزوجين - نمط الشريكين', 'For Couples — Partner Sync Mode')}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black">
            {tx('نمط الشريكين والميثاق الزوجي 💑', 'Couples Mode & Marital Charter 💑')}
          </h1>
          <p className="text-xs sm:text-sm text-amber-100 leading-relaxed max-w-2xl font-medium">
            {tx(
              'دعوة الشريك لاستخدام ميثاق سوية. يقارن مستشارك الذكي الرؤى ولغات الحب وتوقعات الحوار لإبراز نقاط القوة وبناء خطة توافق زوجي هادئة ومستقرة.',
              'Invite your partner to experience Mithaq together. Your Smart Advisor compares perspectives, love languages, and communication expectations to build lasting harmony.'
            )}
          </p>
        </div>

        {/* Invite Spouse Widget */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-start">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                {tx('الشريك انضم بالفعل:', 'Partner already linked:')}{' '}
                <strong className="text-[#0F5C5A] dark:text-[#C89B3C]">{spouseDisplayName}</strong>
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              {tx('رمز الربط الخاص بحسابكما الزوجي الموحد:', 'Private invite code for your linked couple space:')}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700" dir="ltr">
            <span className="font-mono font-black text-sm text-[#0F5C5A] dark:text-[#C89B3C] px-3">
              {assessment.inviteCode}
            </span>
            <button
              onClick={handleCopyCode}
              className="px-3 py-1.5 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold hover:bg-[#157A77] transition flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? tx('تم النسخ', 'Copied') : tx('نسخ الرمز', 'Copy Code')}</span>
            </button>
          </div>
        </div>

        {/* Compatibility Scores */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2 text-center">
            <span className="text-xs font-extrabold text-slate-500 uppercase">
              {tx('نسبة التوافق الزوجي الموحد', 'Overall Couple Compatibility')}
            </span>
            <div className="text-4xl font-black text-[#0F5C5A] dark:text-[#C89B3C]">
              {assessment.compatibilityScore}%
            </div>
            <p className="text-xs text-emerald-600 font-bold">
              {tx('انسجام وتكامل ممتاز في القيم والأهداف الأسرية', 'Strong alignment in core family values and goals')}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2 text-center">
            <span className="text-xs font-extrabold text-slate-500 uppercase">
              {tx('مستوى التفاهم والتواصل اليومي', 'Daily Communication Index')}
            </span>
            <div className="text-4xl font-black text-[#0F5C5A] dark:text-[#C89B3C]">
              {assessment.communicationIndex}%
            </div>
            <p className="text-xs text-emerald-600 font-bold">
              {tx('حوار إيجابي يتطلب فقط تثبيت أوقات النقاش', 'Healthy dialogue that benefits from scheduled check-ins')}
            </p>
          </div>
        </div>

        {/* Strengths & Weaknesses Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <div className="p-6 rounded-3xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-4">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <h3 className="font-extrabold text-base">
                {tx('ركائز القوة والانسجام في العلاقة', 'Pillars of Strength & Harmony')}
              </h3>
            </div>
            <ul className="space-y-2.5">
              {strengthsList.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses / Growth Areas */}
          <div className="p-6 rounded-3xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-4">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <TrendingUp className="w-5 h-5 text-amber-600" />
              <h3 className="font-extrabold text-base">
                {tx('مجالات يحتاجها التوافق لتجنب الضغوط', 'Growth Areas to Ease Daily Pressure')}
              </h3>
            </div>
            <ul className="space-y-2.5">
              {weaknessesList.map((wk, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                  <span>{wk}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Personal & Mutual Improvement Plan */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-[#C89B3C]" />
            <span>{tx('خطة تحسين التواصل الزوجي الموصى بها من مستشارك الذكي', "Smart Advisor's Recommended Couple Action Plan")}</span>
          </h3>

          <div className="space-y-3">
            {improvementList.map((plan, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-xl bg-[#0F5C5A] text-white font-black text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{plan}</span>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                  {tx('موصى به', 'Recommended')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PaywallGate>
  );
}
