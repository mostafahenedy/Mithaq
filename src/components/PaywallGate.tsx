import React from 'react';
import { Lock, Crown, Sparkles, CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';
import { SubscriptionTier, User } from '../types';
import { hasRequiredTier, getTierLabelAr } from '../utils/entitlements';
import { useLanguage } from '../contexts/LanguageContext';

interface PaywallGateProps {
  user: User;
  requiredTier: 'plus' | 'vip';
  featureTitle: string;
  featureDescription: string;
  benefits: string[];
  onUpgradeClick: () => void;
  children: React.ReactNode;
}

export const PaywallGate: React.FC<PaywallGateProps> = ({
  user,
  requiredTier,
  featureTitle,
  featureDescription,
  benefits,
  onUpgradeClick,
  children
}) => {
  const { lang, isAr, tx, formatPrice } = useLanguage();

  if (hasRequiredTier(user, requiredTier as SubscriptionTier)) {
    return <>{children}</>;
  }

  const isVip = requiredTier === 'vip';
  const priceLabel = `${formatPrice(isVip ? 599 : 199)} / ${tx('شهرياً', 'month')}`;

  return (
    <div className="max-w-4xl mx-auto py-6 px-2 sm:px-4">
      <div className={`relative overflow-hidden rounded-3xl border-2 p-6 sm:p-10 shadow-xl ${
        isVip
          ? 'bg-gradient-to-br from-[#0B1A19] via-[#122625] to-[#1D2D2B] border-[#C89B3C] text-white'
          : 'bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/30 dark:from-[#0B1A19] dark:via-[#122625] dark:to-[#0B1A19] border-[#0F5C5A] text-slate-900 dark:text-white'
      }`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black bg-[#C89B3C]/20 text-[#C89B3C] border border-[#C89B3C]/40">
              <Lock className="w-3.5 h-3.5" />
              <span>{tx('ميزة مخصصة لمشتركي', 'Exclusive to')} {getTierLabelAr(requiredTier, lang)}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black leading-tight">
              {featureTitle}
            </h2>

            <p className={`text-xs sm:text-sm leading-relaxed font-medium ${
              isVip ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
            }`}>
              {featureDescription}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {benefits.map((b, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`w-full md:w-72 shrink-0 rounded-2xl p-5 border space-y-4 text-center ${
            isVip
              ? 'bg-white/5 border-white/15'
              : 'bg-white dark:bg-[#0B1A19] border-slate-200 dark:border-slate-800 shadow-md'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-[#C89B3C]/20 text-[#C89B3C] flex items-center justify-center mx-auto">
              <Crown className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-bold opacity-75 block">
                {tx('باقتك الحالية:', 'Current Plan:')} {getTierLabelAr(user.subscription, lang)}
              </span>
              <div className="text-xl font-black mt-1 text-[#C89B3C]">{priceLabel}</div>
            </div>

            <button
              onClick={onUpgradeClick}
              className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs transition shadow-lg flex items-center justify-center gap-2 ${
                isVip
                  ? 'bg-[#C89B3C] hover:bg-[#b58a32] text-slate-950'
                  : 'bg-[#0F5C5A] hover:bg-[#157A77] text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{tx('ترقية الباقة وفتح الميزة', 'Upgrade & Unlock Feature')}</span>
              {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
