import React, { useState } from 'react';
import { Smartphone, Copy, Check, X, Apple, Chrome } from 'lucide-react';
import { MITHAQ_POSTER_SRC } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { useLanguage } from '../contexts/LanguageContext';

interface MobileAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileAccessModal: React.FC<MobileAccessModalProps> = ({ isOpen, onClose }) => {
  const { tx } = useLanguage();
  const [copied, setCopied] = useState(false);
  const appUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://ais-pre-sm7ztqbxjobfb26xwhavgw-886448666323.europe-west2.run.app';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(appUrl)}`;

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(appUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
        
        {/* HEADER */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-[#0F5C5A]">
              <Smartphone className="w-5 h-5 text-[#0F5C5A] dark:text-[#C89B3C]" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                {tx('طرق فتح التطبيق عبر الهاتف الذكي', 'Open Mithaq on Your Phone')}
              </h3>
              <p className="text-[11px] text-slate-500">
                {tx('افتح منصة ميثاق مباشرة على الأيفون والأندرويد', 'Open Mithaq directly on iOS & Android')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* QR CODE & MOBILE SPLASH PREVIEW */}
        <div className="text-center space-y-3 bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            {tx('1. وجه كاميرا جوالك نحو رمز الـ QR أدناه للفتح الفوري:', '1. Scan the QR code below with your phone camera:')}
          </span>

          <div className="flex items-center justify-center gap-3">
            <div className="inline-block p-2.5 bg-white rounded-2xl shadow-md border border-slate-200">
              <img
                src={qrCodeUrl}
                alt={tx('QR Code منصة ميثاق', 'Mithaq QR Code')}
                className="w-36 h-36 object-contain rounded-xl"
              />
            </div>
            <div className="w-24 rounded-2xl overflow-hidden shadow-md border border-[#C89B3C]/40 bg-[#0A4241] shrink-0">
              <img
                src={MITHAQ_POSTER_SRC}
                alt={tx('واجهة تطبيق ميثاق على الجوال', 'Mithaq Mobile Poster')}
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover block"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 font-medium">
            {tx(
              'يعمل مباشرة مع كاميرا الآيفون والأندرويد دون الحاجة لتنزيل تطبيقات إضافية.',
              'Works directly with iPhone and Android cameras with no extra store download required.'
            )}
          </p>
        </div>

        {/* DIRECT LINK COPY */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            {tx('2. أو انسخ الرابط المباشر وأرسله لجوالك:', '2. Or copy the direct link to your phone:')}
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={appUrl}
              className="w-full bg-slate-100 dark:bg-slate-900 px-3 py-2.5 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-left"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2.5 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-bold text-xs transition shrink-0 flex items-center gap-1.5 shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>{tx('تم النسخ!', 'Copied!')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{tx('نسخ', 'Copy')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* IN-APP DIRECT INSTALL BUTTON (WHEN ON MOBILE/CHROME/IOS) */}
        <PWAInstallButton variant="modal" onInstalled={onClose} />

        {/* INSTALL AS PWA ON MOBILE */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-900 dark:text-white block">
            {tx('3. كيفية تثبيت التطبيق على شاشة الجوال كأيقونة تطبيق مستقلة:', '3. How to install as a standalone Home Screen app:')}
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {/* iOS */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                <Apple className="w-4 h-4" />
                <span>{tx('أجهزة آيفون (iOS):', 'iPhone (iOS):')}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {tx(
                  'افتح الرابط في متصفح Safari 👈 اضغط زر المشاركة (Share) 👈 اختر "إضافة إلى الشاشة الرئيسية Add to Home Screen".',
                  'Open in Safari → tap Share → choose "Add to Home Screen".'
                )}
              </p>
            </div>

            {/* Android */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-600">
                <Chrome className="w-4 h-4" />
                <span>{tx('أجهزة أندرويد (Android):', 'Android:')}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {tx(
                  'افتح الرابط في Chrome 👈 اضغط القائمة (⋮) 👈 اختر "تثبيت التطبيق Install App" أو "الإضافة للشاشة الرئيسية".',
                  'Open in Chrome → tap menu (⋮) → tap "Install App" or "Add to Home Screen".'
                )}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 transition"
        >
          {tx('إغلاق', 'Close')}
        </button>

      </div>
    </div>
  );
};
