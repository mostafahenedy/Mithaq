import { SubscriptionTier, User } from '../types';

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  plus: 1,
  vip: 2
};

export function hasRequiredTier(user: User, required: SubscriptionTier): boolean {
  if (user.role === 'admin') return true;
  return (TIER_RANK[user.subscription] ?? 0) >= (TIER_RANK[required] ?? 0);
}

export function getTierLabelAr(tier: SubscriptionTier, lang: 'ar' | 'en' = 'ar'): string {
  switch (tier) {
    case 'vip':
      return lang === 'en' ? 'Serenity Comprehensive (VIP)' : 'باقة السكينة الشاملة (VIP)';
    case 'plus':
      return lang === 'en' ? 'Mithaq Golden Family (Plus)' : 'باقة ميثاق الذهبية الأسرية (Plus)';
    default:
      return lang === 'en' ? 'Free Starter Plan' : 'الباقة المجانية الأساسية';
  }
}

export function getTierShortBadge(tier: SubscriptionTier, lang: 'ar' | 'en' = 'ar'): string {
  switch (tier) {
    case 'vip':
      return 'VIP';
    case 'plus':
      return 'Plus';
    default:
      return lang === 'en' ? 'Free' : 'مجاني';
  }
}

export function getSessionEffectivePrice(basePrice: number, user: User, lang: 'ar' | 'en' = 'ar'): {
  finalPrice: number;
  discountReason: string | null;
} {
  if (user.subscription === 'vip' || user.role === 'admin') {
    return {
      finalPrice: 0,
      discountReason:
        lang === 'en'
          ? 'Included free with Serenity VIP plan'
          : 'مشمولة مجاناً ضمن مزايا باقة السكينة VIP'
    };
  }
  if (user.subscription === 'plus') {
    return {
      finalPrice: Math.round(basePrice * 0.9),
      discountReason:
        lang === 'en'
          ? '10% discount for Mithaq Golden Plus members'
          : 'خصم 10% لمشتركي باقة ميثاق الذهبية'
    };
  }
  return {
    finalPrice: basePrice,
    discountReason: null
  };
}
