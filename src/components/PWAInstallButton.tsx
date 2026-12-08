import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../contexts/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'drawer' | 'modal';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'navbar',
  onInstalled,
}) => {
  const { tx } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const accepted = await install();
    if (accepted) {
      onInstalled?.();
    }
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'drawer' || variant === 'modal'
            ? 'w-full p-3 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md border border-[#C89B3C]/40 transition'
            : 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-white text-xs font-bold shadow-sm border border-[#C89B3C]/40 transition'
        }
        title={tx('تثبيت تطبيق ميثاق على الهاتف', 'Install Mithaq App')}
      >
        <Download className="w-4 h-4 text-[#C89B3C]" />
        <span>{tx('تثبيت التطبيق', 'Install App')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'drawer' || variant === 'modal'
              ? 'w-full p-3 rounded-xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md border border-[#C89B3C]/40 transition'
              : 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F5C5A]/10 dark:bg-white/10 text-[#0F5C5A] dark:text-[#C89B3C] hover:bg-[#0F5C5A]/20 text-xs font-bold border border-[#0F5C5A]/20 transition'
          }
          title={tx('تثبيت على الآيفون', 'Install on iPhone')}
        >
          <Smartphone className="w-4 h-4 text-[#C89B3C]" />
          <span>{tx('تثبيت على الآيفون', 'Install on iPhone')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0B1A19] p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                  {tx('تثبيت تطبيق ميثاق على الآيفون', 'Install Mithaq on iPhone')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <Share className="w-4 h-4 text-[#0F5C5A] dark:text-[#C89B3C] shrink-0 mt-0.5" />
                  <span>
                    {tx(
                      '1. افتح الموقع في متصفح Safari واضغط زر المشاركة (Share) في شريط المتصفح.',
                      '1. Open Mithaq in Safari and tap the Share button in the browser bar.'
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <PlusSquare className="w-4 h-4 text-[#0F5C5A] dark:text-[#C89B3C] shrink-0 mt-0.5" />
                  <span>
                    {tx(
                      '2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen) ثم اضغط إضافة.',
                      '2. Scroll down, tap "Add to Home Screen", then tap Add.'
                    )}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] py-2.5 text-xs font-bold text-white transition"
              >
                {tx('فهمت، إغلاق', 'Got it, Close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
