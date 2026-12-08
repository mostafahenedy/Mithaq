import type { Language } from '../contexts/LanguageContext';

export type SupportedCurrency = 'EGP' | 'SAR' | 'AED' | 'KWD' | 'QAR' | 'JOD' | 'USD';

export interface CurrencyMeta {
  code: SupportedCurrency;
  rateFromEgp: number;
  symbolAr: string;
  symbolEn: string;
  labelAr: string;
  labelEn: string;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  {
    code: 'EGP',
    rateFromEgp: 1,
    symbolAr: 'ج.م',
    symbolEn: 'EGP',
    labelAr: 'مصر (ج.م)',
    labelEn: 'Egypt (EGP)',
    decimals: 0,
  },
  {
    code: 'SAR',
    rateFromEgp: 0.075,
    symbolAr: 'ر.س',
    symbolEn: 'SAR',
    labelAr: 'السعودية (ر.س)',
    labelEn: 'Saudi Arabia (SAR)',
    decimals: 0,
  },
  {
    code: 'AED',
    rateFromEgp: 0.074,
    symbolAr: 'د.إ',
    symbolEn: 'AED',
    labelAr: 'الإمارات (د.إ)',
    labelEn: 'UAE (AED)',
    decimals: 0,
  },
  {
    code: 'KWD',
    rateFromEgp: 0.0062,
    symbolAr: 'د.ك',
    symbolEn: 'KWD',
    labelAr: 'الكويت (د.ك)',
    labelEn: 'Kuwait (KWD)',
    decimals: 1,
  },
  {
    code: 'QAR',
    rateFromEgp: 0.073,
    symbolAr: 'ر.ق',
    symbolEn: 'QAR',
    labelAr: 'قطر (ر.ق)',
    labelEn: 'Qatar (QAR)',
    decimals: 0,
  },
  {
    code: 'JOD',
    rateFromEgp: 0.0142,
    symbolAr: 'د.أ',
    symbolEn: 'JOD',
    labelAr: 'الأردن (د.أ)',
    labelEn: 'Jordan (JOD)',
    decimals: 1,
  },
  {
    code: 'USD',
    rateFromEgp: 0.02,
    symbolAr: '$',
    symbolEn: 'USD',
    labelAr: 'دولي ($)',
    labelEn: 'Global (USD)',
    decimals: 0,
  },
];

export function getCurrencyMeta(code: SupportedCurrency): CurrencyMeta {
  return SUPPORTED_CURRENCIES.find((c) => c.code === code) || SUPPORTED_CURRENCIES[0];
}

export function getCurrencySymbol(code: SupportedCurrency, lang: Language): string {
  const meta = getCurrencyMeta(code);
  return lang === 'ar' ? meta.symbolAr : meta.symbolEn;
}

export function convertFromEgp(amountEgp: number, code: SupportedCurrency): number {
  const meta = getCurrencyMeta(code);
  if (code === 'EGP') return Number(amountEgp.toFixed(2));
  const raw = amountEgp * meta.rateFromEgp;
  if (meta.decimals === 0) {
    return Math.max(1, Math.round(raw));
  }
  return Number(Math.max(0.5, raw).toFixed(meta.decimals));
}

export function formatConvertedPrice(
  amountEgp: number,
  code: SupportedCurrency,
  lang: Language,
  options?: { exactEgpDecimals?: boolean }
): string {
  if (amountEgp === 0) {
    return lang === 'ar' ? 'مجاناً' : 'Free';
  }
  const value =
    code === 'EGP' && !options?.exactEgpDecimals
      ? Number.isInteger(amountEgp)
        ? amountEgp.toString()
        : amountEgp.toFixed(2)
      : convertFromEgp(amountEgp, code).toString();
  if (code === 'USD') {
    return lang === 'ar' ? `${value} دولار` : `$${value}`;
  }
  return `${value} ${getCurrencySymbol(code, lang)}`;
}
