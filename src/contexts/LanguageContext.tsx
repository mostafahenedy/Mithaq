import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  SupportedCurrency,
  SUPPORTED_CURRENCIES,
  getCurrencySymbol,
  formatConvertedPrice,
} from '../utils/currency';

export type Language = 'ar' | 'en';

interface LanguageContextValue {
  lang: Language;
  isAr: boolean;
  dir: 'rtl' | 'ltr';
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  tx: (arText: string, enText: string) => string;
  currency: SupportedCurrency;
  setCurrency: (currency: SupportedCurrency) => void;
  currencyLabel: string;
  formatPrice: (amountEgp: number, options?: { exactEgpDecimals?: boolean }) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  isAr: true,
  dir: 'rtl',
  setLang: () => {},
  toggleLang: () => {},
  tx: (arText) => arText,
  currency: 'EGP',
  setCurrency: () => {},
  currencyLabel: 'ج.م',
  formatPrice: (amountEgp) => `${amountEgp} ج.م`,
});

const STORAGE_KEY = 'mithaq_lang';
const CURRENCY_STORAGE_KEY = 'mithaq_currency';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'ar';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'ar';
  });

  const [currency, setCurrencyState] = useState<SupportedCurrency>(() => {
    if (typeof window === 'undefined') return 'EGP';
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY) as SupportedCurrency | null;
    return SUPPORTED_CURRENCIES.some((c) => c.code === saved) ? (saved as SupportedCurrency) : 'EGP';
  });

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title =
      lang === 'ar'
        ? 'ميثاق | حيث يبدأ التفاهم والاستقرار الأسري'
        : 'Mithaq | Where Family Understanding & Serenity Begin';
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  const tx = (arText: string, enText: string) => (lang === 'ar' ? arText : enText);
  const setCurrency = (next: SupportedCurrency) => setCurrencyState(next);
  const currencyLabel = getCurrencySymbol(currency, lang);
  const formatPrice = (amountEgp: number, options?: { exactEgpDecimals?: boolean }) =>
    formatConvertedPrice(amountEgp, currency, lang, options);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isAr: lang === 'ar',
        dir: lang === 'ar' ? 'rtl' : 'ltr',
        setLang,
        toggleLang,
        tx,
        currency,
        setCurrency,
        currencyLabel,
        formatPrice,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
