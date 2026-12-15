import { SubscriptionTier, User } from '../types';

export function hasRequiredTier(_user: User, _required: SubscriptionTier): boolean {
  // Mithaq is 100% free and open to all families across the Arab world.
  return true;
}

export function getTierLabelAr(_tier: SubscriptionTier, lang: 'ar' | 'en' = 'ar'): string {
  return lang === 'en' ? 'Mithaq Free Public Access' : 'عضوية ميثاق المجانية الشاملة';
}

export function getTierShortBadge(_tier: SubscriptionTier, lang: 'ar' | 'en' = 'ar'): string {
  return lang === 'en' ? 'Free • Open' : 'مجاني بالكامل';
}

export function getSessionEffectivePrice(basePrice: number, user: User, lang: 'ar' | 'en' = 'ar'): {
  finalPrice: number;
  discountReason: string | null;
} {
  if (user.role === 'admin') {
    return {
      finalPrice: 0,
      discountReason: lang === 'en' ? 'Admin testing access' : 'وصول إداري'
    };
  }
  return {
    finalPrice: basePrice,
    discountReason: null
  };
}
