import React, { useEffect, useState, useRef } from 'react';
import { Megaphone, ExternalLink, Sparkles, Mail } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export interface PublicAdConfig {
  adsEnabled: boolean;
  adsenseClientId: string;
  adsenseSlotBanner: string;
  adsenseSlotCard: string;
  sponsorName: string;
  sponsorTitle: string;
  sponsorDescription: string;
  sponsorCta: string;
  sponsorUrl: string;
  sponsorEmail: string;
  sponsorBadge: string;
}

interface AdSlotProps {
  variant?: 'banner' | 'card';
  className?: string;
  onAdvertiseClick?: () => void;
}

let cachedAdConfig: PublicAdConfig | null = null;
let inflightAdConfig: Promise<PublicAdConfig | null> | null = null;

export function invalidateAdConfigCache() {
  cachedAdConfig = null;
  inflightAdConfig = null;
}

async function loadPublicAdConfig(): Promise<PublicAdConfig | null> {
  if (cachedAdConfig) return cachedAdConfig;
  if (!inflightAdConfig) {
    inflightAdConfig = fetch('/api/ads/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.adSettings) {
          cachedAdConfig = data.adSettings;
          return cachedAdConfig;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inflightAdConfig = null;
      });
  }
  return inflightAdConfig;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  variant = 'banner',
  className = '',
  onAdvertiseClick
}) => {
  const { tx, isAr } = useLanguage();
  const [config, setConfig] = useState<PublicAdConfig | null>(cachedAdConfig);
  const adsenseRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    let mounted = true;
    loadPublicAdConfig().then((cfg) => {
      if (mounted && cfg) setConfig(cfg);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const slotId =
    variant === 'card'
      ? config?.adsenseSlotCard || config?.adsenseSlotBanner || ''
      : config?.adsenseSlotBanner || config?.adsenseSlotCard || '';

  const hasAdSense = Boolean(config?.adsEnabled && config?.adsenseClientId && slotId);
  const hasSponsor = Boolean(config?.adsEnabled && config?.sponsorTitle && config?.sponsorUrl);

  useEffect(() => {
    if (!hasAdSense || !config?.adsenseClientId) return;
    try {
      const existingScript = document.querySelector(`script[data-adsense-client="${config.adsenseClientId}"]`);
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.adsenseClientId)}`;
        script.crossOrigin = 'anonymous';
        script.setAttribute('data-adsense-client', config.adsenseClientId);
        document.head.appendChild(script);
      }
      const win = window as any;
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
    } catch {
      // ignore adblocker / sandbox errors
    }
  }, [hasAdSense, config?.adsenseClientId, slotId]);

  if (config && !config.adsEnabled) {
    return null;
  }

  // 1. Live Google AdSense Unit (when configured by Admin)
  if (hasAdSense && config) {
    return (
      <div
        className={`rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 p-4 shadow-sm overflow-hidden ${className}`}
      >
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-2">
          <span>{tx('مساحة إعلانية مدعومة', 'Sponsored Ad')}</span>
          <span>Google AdSense</span>
        </div>
        <ins
          ref={adsenseRef}
          className="adsbygoogle block min-h-[90px] w-full"
          data-ad-client={config.adsenseClientId}
          data-ad-slot={slotId}
          data-ad-format={variant === 'card' ? 'rectangle' : 'auto'}
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  // 2. Direct Sponsor Banner (when configured by Admin)
  if (hasSponsor && config) {
    return (
      <div
        className={`rounded-3xl bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/50 dark:from-[#122625] dark:via-[#0F201F] dark:to-[#0B1A19] border border-[#C89B3C]/40 p-5 sm:p-6 shadow-sm flex flex-col ${
          variant === 'card' ? 'gap-4' : 'md:flex-row md:items-center justify-between gap-4'
        } ${className}`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C89B3C]/20 text-[#0F5C5A] dark:text-[#C89B3C] text-[10px] font-black border border-[#C89B3C]/30">
              <Sparkles className="w-3 h-3" />
              <span>{config.sponsorBadge || tx('راعي ميثاق المعتمد', 'Official Sponsor')}</span>
            </span>
            {config.sponsorName && (
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {config.sponsorName}
              </span>
            )}
          </div>
          <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
            {config.sponsorTitle}
          </h4>
          {config.sponsorDescription && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {config.sponsorDescription}
            </p>
          )}
        </div>

        <a
          href={config.sponsorUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-extrabold text-xs transition shadow-sm"
        >
          <span>{config.sponsorCta || tx('تعرف على المزيد', 'Learn More')}</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#C89B3C]" />
        </a>
      </div>
    );
  }

  // 3. Clean Default "Sponsor / Advertise Here" Card (keeps free service sustainable & signals readiness)
  const contactEmail = config?.sponsorEmail || 'mhenedy87@gmail.com';
  return (
    <div
      className={`rounded-3xl bg-white/80 dark:bg-[#122625]/80 border border-dashed border-[#C89B3C]/50 p-4 sm:p-5 flex flex-col ${
        variant === 'card' ? 'gap-3' : 'sm:flex-row sm:items-center justify-between gap-4'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[#C89B3C]/15 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C]">
              {tx('مساحة إعلانية • دعم الخدمة المجانية', 'Ad Space • Sustaining Free Access')}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
            {tx(
              'أعلن لعلامتك التجارية أمام آلاف الأسر العربية في مصر والخليج والوطن العربي',
              'Reach Arab families across Egypt, the GCC, and the wider Arab world'
            )}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {tx(
              'ميثاق منصة خدمية مجانية بالكامل — رعايتكم تساهم في استمرار الذكاء الاصطناعي المجاني للجميع.',
              'Mithaq is 100% free for families — sponsorships sustain free AI advisors for everyone.'
            )}
          </p>
        </div>
      </div>

      {onAdvertiseClick ? (
        <button
          type="button"
          onClick={onAdvertiseClick}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#C89B3C] hover:bg-[#b58a32] text-slate-950 font-black text-xs transition shadow-sm"
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>{tx('احجز مساحة إعلانية', 'Advertise With Us')}</span>
        </button>
      ) : (
        <a
          href={`mailto:${contactEmail}?subject=${encodeURIComponent(
            isAr ? 'طلب رعاية أو إعلان في منصة ميثاق' : 'Mithaq Advertising & Sponsorship Inquiry'
          )}`}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#C89B3C] hover:bg-[#b58a32] text-slate-950 font-black text-xs transition shadow-sm"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>{tx('أعلن معنا', 'Sponsor Mithaq')}</span>
        </a>
      )}
    </div>
  );
};
