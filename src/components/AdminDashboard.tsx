import React, { useState, useEffect } from 'react';
import {
  Users,
  DollarSign,
  Activity,
  Server,
  Sparkles,
  Receipt,
  Crown,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Link2,
  Landmark,
  BarChart2,
  Megaphone
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatApiError, apiFetch } from '../utils/authToken';
import { invalidateAdConfigCache } from './AdSlot';

interface PendingTransfer {
  id: string;
  user_id: string;
  source_type: string;
  reference_id: string;
  billing_cycle: string | null;
  method: string;
  total_halalas: number;
  provider_payment_id: string | null;
  metadata_json: string | null;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  user_phone: string | null;
}

interface AdminOverview {
  kpis: {
    usersTotal: number;
    paidUsersTotal: number;
    appointmentsTotal: number;
    totalRevenueSar: number;
    totalCommissionSar: number;
    totalPaidOutSar: number;
    availablePayoutSar: number;
  };
  recentPayments: Array<{
    id: string;
    invoice_number: string;
    source_type: string;
    reference_id: string;
    method: string;
    total_halalas: number;
    platform_commission_halalas: number;
    provider: string;
    paid_at: string;
    user_name: string;
  }>;
  pendingConsultants: Array<{
    id: string;
    name: string;
    title: string;
    status: string;
  }>;
  pendingBankTransfers?: PendingTransfer[];
  bankSettings?: {
    bank_name?: string;
    account_holder?: string;
    iban?: string;
    account_number?: string;
    instapay_handle?: string;
    direct_transfer_enabled?: number;
    payout_schedule?: string;
  };
  adSettings?: {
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
  } | null;
  deploymentReadiness?: {
    provider: 'kashier' | 'moyasar' | 'tap' | 'sandbox';
    hasLiveKeys: boolean;
    kashierMode?: 'test' | 'live' | null;
    kashierCurrency?: string;
    hasKashierKeys?: boolean;
    hasKashierMerchantId?: boolean;
    hasKashierApiKey?: boolean;
    hasKashierSecretKey?: boolean;
    hasMoyasarPublishableKey: boolean;
    hasWebhookSecret: boolean;
    hasCustomSessionSecret: boolean;
    hasAppUrl: boolean;
    hasCustomDbPath: boolean;
    dbPath: string;
    hasApplePayVerification: boolean;
    directBankConfigured?: boolean;
  };
}

interface AdminDashboardProps {
  onOpenRevenueCenter?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onOpenRevenueCenter }) => {
  const { lang, isAr, tx } = useLanguage();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);

  const [bankName, setBankName] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [iban, setIban] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [instapayHandle, setInstapayHandle] = useState('');
  const [directTransferEnabled, setDirectTransferEnabled] = useState(true);
  const [payoutSchedule, setPayoutSchedule] = useState<'weekly' | 'monthly'>('weekly');
  const [savingBank, setSavingBank] = useState(false);
  const [bankSavedMsg, setBankSavedMsg] = useState<string | null>(null);
  const [bankErrorMsg, setBankErrorMsg] = useState<string | null>(null);

  // Ads & Direct Sponsors Settings
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [adsenseClientId, setAdsenseClientId] = useState('');
  const [adsenseSlotBanner, setAdsenseSlotBanner] = useState('');
  const [adsenseSlotCard, setAdsenseSlotCard] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorTitle, setSponsorTitle] = useState('');
  const [sponsorDescription, setSponsorDescription] = useState('');
  const [sponsorCta, setSponsorCta] = useState('');
  const [sponsorUrl, setSponsorUrl] = useState('');
  const [sponsorEmail, setSponsorEmail] = useState('mhenedy87@gmail.com');
  const [sponsorBadge, setSponsorBadge] = useState('');
  const [savingAds, setSavingAds] = useState(false);
  const [adSavedMsg, setAdSavedMsg] = useState<string | null>(null);
  const [adErrorMsg, setAdErrorMsg] = useState<string | null>(null);

  const currencyLabel = tx('ج.م', 'EGP');

  const handleCopyUrl = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard failure
    }
  };

  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) {
        setError(formatApiError(data, tx('غير مصرح بالوصول للوحة الإدارة', 'Unauthorized access to Admin Dashboard'), lang));
        return;
      }
      setOverview(data);
      if (data.bankSettings) {
        setBankName(data.bankSettings.bank_name || '');
        setAccountHolder(data.bankSettings.account_holder || '');
        setIban(data.bankSettings.iban || '');
        setAccountNumber(data.bankSettings.account_number || '');
        setSwiftCode(data.bankSettings.swift_code || '');
        setInstapayHandle(data.bankSettings.instapay_handle || '');
        setDirectTransferEnabled(data.bankSettings.direct_transfer_enabled !== 0);
        setPayoutSchedule(data.bankSettings.payout_schedule === 'monthly' ? 'monthly' : 'weekly');
      }
      if (data.adSettings) {
        setAdsEnabled(data.adSettings.adsEnabled !== false);
        setAdsenseClientId(data.adSettings.adsenseClientId || '');
        setAdsenseSlotBanner(data.adSettings.adsenseSlotBanner || '');
        setAdsenseSlotCard(data.adSettings.adsenseSlotCard || '');
        setSponsorName(data.adSettings.sponsorName || '');
        setSponsorTitle(data.adSettings.sponsorTitle || '');
        setSponsorDescription(data.adSettings.sponsorDescription || '');
        setSponsorCta(data.adSettings.sponsorCta || '');
        setSponsorUrl(data.adSettings.sponsorUrl || '');
        setSponsorEmail(data.adSettings.sponsorEmail || 'mhenedy87@gmail.com');
        setSponsorBadge(data.adSettings.sponsorBadge || '');
      }
    } catch {
      setError(tx('تعذر جلب بيانات لوحة الإدارة', 'Failed to load admin overview'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleSaveAdSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdSavedMsg(null);
    setAdErrorMsg(null);
    setSavingAds(true);
    try {
      const res = await apiFetch('/api/admin/ad-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adsEnabled,
          adsenseClientId,
          adsenseSlotBanner,
          adsenseSlotCard,
          sponsorName,
          sponsorTitle,
          sponsorDescription,
          sponsorCta,
          sponsorUrl,
          sponsorEmail,
          sponsorBadge
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setAdErrorMsg(formatApiError(data, tx('تعذر حفظ إعدادات الإعلانات', 'Could not save ad settings'), lang));
        return;
      }
      invalidateAdConfigCache();
      setAdSavedMsg(
        tx(
          'تم حفظ إعدادات الإعلانات والرعاة بنجاح وتحديث المساحات الإعلانية!',
          'AdSense & Sponsor settings saved and active across platform ad slots!'
        )
      );
      await fetchOverview();
    } catch {
      setAdErrorMsg(tx('تعذر الاتصال بالخادم', 'Server connection error'));
    } finally {
      setSavingAds(false);
    }
  };

  const handleSaveBankSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankSavedMsg(null);
    setBankErrorMsg(null);
    setSavingBank(true);
    try {
      const res = await apiFetch('/api/admin/bank-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankName,
          accountHolder,
          iban,
          accountNumber,
          swiftCode,
          instapayHandle,
          payoutSchedule,
          directTransferEnabled
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setBankErrorMsg(formatApiError(data, tx('تعذر حفظ البيانات البنكية', 'Could not save bank settings'), lang));
        return;
      }
      setBankSavedMsg(
        tx(
          'تم حفظ بيانات حسابك الشخصي وإنستاباي بنجاح وتفعيله للعملاء!',
          'Personal bank & InstaPay settings saved and active for customers!'
        )
      );
      await fetchOverview();
    } catch {
      setBankErrorMsg(tx('تعذر الاتصال بالخادم', 'Server connection error'));
    } finally {
      setSavingBank(false);
    }
  };

  const handleDecision = async (id: string, decision: 'approve' | 'reject') => {
    try {
      await apiFetch(`/api/admin/consultants/${id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision })
      });
      if (overview) {
        setOverview({
          ...overview,
          pendingConsultants: overview.pendingConsultants.filter(p => p.id !== id)
        });
      }
    } catch {
      // ignore
    }
  };

  const handleBankTransferDecision = async (paymentId: string, decision: 'approve' | 'reject') => {
    setBusyTransferId(paymentId);
    try {
      const res = await apiFetch(`/api/admin/bank-transfers/${paymentId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision })
      });
      if (res.ok) {
        await fetchOverview();
      }
    } catch {
      // ignore
    } finally {
      setBusyTransferId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 text-center text-sm font-bold text-slate-500">
        {tx('جاري تحميل بيانات الإدارة الحية من قاعدة البيانات...', 'Loading live admin data from database...')}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="p-8 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center text-sm font-bold text-rose-700 dark:text-rose-300">
        {error || tx('غير مصرح بالوصول', 'Unauthorized')}
      </div>
    );
  }

  const pendingTransfers = overview.pendingBankTransfers || [];

  return (
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="bg-[#0B1A19] text-white rounded-3xl p-6 sm:p-8 border border-[#C89B3C]/30 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black">
              {tx('لوحة الإدارة التنفيذية والعمليات - ميثاق', 'Mithaq Executive Operations & Admin Dashboard')}
            </h2>
            <span className="text-[10px] bg-emerald-500 text-slate-900 font-extrabold px-2.5 py-0.5 rounded-full">
              Live SQLite DB
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {tx(
              'مراقبة الأداء الفعلي، الإيرادات المسجلة، التحويلات البنكية المباشرة، واعتماد المستشارين الجدد.',
              'Monitor live performance, recorded revenue, direct bank/InstaPay transfers, and consultant approvals.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenRevenueCenter && (
            <button
              type="button"
              onClick={onOpenRevenueCenter}
              className="px-4 py-2.5 rounded-2xl bg-[#C89B3C] text-slate-950 font-black text-xs hover:bg-[#b58a32] transition flex items-center gap-1.5 shadow-md"
            >
              <BarChart2 className="w-4 h-4" />
              <span>{tx('إدارة الأرباح والباقات', 'Revenue & Plans')}</span>
            </button>
          )}
          <div className="flex items-center gap-2 bg-white/5 p-3 rounded-2xl border border-white/10 text-xs">
            <Server className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>{tx('قاعدة البيانات والخادم: متصل ومؤمن', 'Database & Server: Connected & Secured')}</span>
          </div>
        </div>
      </div>

      {/* Live Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{tx('إجمالي المستخدمين المسجلين', 'Total Registered Users')}</span>
            <Users className="w-4 h-4 text-[#0F5C5A]" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">{overview.kpis.usersTotal}</h3>
          <span className="text-[10px] text-emerald-600 font-bold">
            {overview.kpis.paidUsersTotal} {tx('مشترك في باقات مدفوعة', 'paid subscribers')}
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{tx('إجمالي الإيرادات المسجلة', 'Total Recorded Revenue')}</span>
            <DollarSign className="w-4 h-4 text-[#C89B3C]" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {overview.kpis.totalRevenueSar.toLocaleString()} <span className="text-xs font-bold text-slate-400">{currencyLabel}</span>
          </h3>
          <span className="text-[10px] text-emerald-600 font-bold">
            {tx('صافي عمولات/دخل المنصة:', 'Net Platform Revenue:')}{' '}
            {overview.kpis.totalCommissionSar.toLocaleString()} {currencyLabel}
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{tx('الرصيد المتاح للتسوية', 'Available Balance')}</span>
            <Crown className="w-4 h-4 text-[#C89B3C]" />
          </div>
          <h3 className="text-2xl font-black text-[#0F5C5A] dark:text-[#C89B3C] font-mono">
            {overview.kpis.availablePayoutSar.toLocaleString()} <span className="text-xs font-bold text-slate-400">{currencyLabel}</span>
          </h3>
          <span className="text-[10px] text-slate-400">
            {tx('المسوّى سابقاً:', 'Previously settled:')} {overview.kpis.totalPaidOutSar.toLocaleString()} {currencyLabel}
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{tx('الجلسات المحجوزة المدفوعة', 'Paid Booked Sessions')}</span>
            <Activity className="w-4 h-4 text-[#0F5C5A]" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">{overview.kpis.appointmentsTotal}</h3>
          <span className="text-[10px] text-[#0F5C5A] font-bold flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#C89B3C]" />
            <span>{tx('مسجلة في قاعدة البيانات', 'Recorded in database')}</span>
          </span>
        </div>
      </div>

      {/* Google AdSense & Direct Sponsor Configuration Form */}
      <form
        onSubmit={handleSaveAdSettings}
        className="bg-white dark:bg-[#122625] rounded-3xl p-6 border-2 border-[#C89B3C]/40 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#C89B3C]" />
              <span>{tx('إدارة الإعلانات و Google AdSense والرعاة المباشرين', 'Advertising, Google AdSense & Direct Sponsors')}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">
              {tx(
                'تحكم في مساحات الإعلان التي تموّل الخدمة المجانية: أدخل معرف الناشر Google AdSense أو أضف إعلان راعٍ مباشر، دون المساس بغرف الطوارئ أو المحادثات الحساسة.',
                'Control ad placements sustaining free access: enter your Google AdSense publisher ID & slots or configure a direct sponsor banner.'
              )}
            </p>
          </div>
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-black">
            <span>{adsEnabled ? tx('الإعلانات مفعلة', 'Ads Enabled') : tx('الإعلانات متوقفة', 'Ads Paused')}</span>
            <input
              type="checkbox"
              checked={adsEnabled}
              onChange={(e) => setAdsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#0F5C5A]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('معرف ناشر Google AdSense (ca-pub-...)', 'Google AdSense Client ID (ca-pub-...)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={adsenseClientId}
              onChange={(e) => setAdsenseClientId(e.target.value)}
              placeholder="ca-pub-0000000000000000"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('رقم وحدة البانر (Banner Slot ID)', 'Banner Ad Slot ID')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={adsenseSlotBanner}
              onChange={(e) => setAdsenseSlotBanner(e.target.value)}
              placeholder="1234567890"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('بريد استقبال طلبات الإعلان والرعاية', 'Sponsorship Contact Email')}
            </label>
            <input
              type="email"
              dir="ltr"
              value={sponsorEmail}
              onChange={(e) => setSponsorEmail(e.target.value)}
              placeholder="mhenedy87@gmail.com"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
          <p className="font-extrabold text-slate-700 dark:text-slate-200">
            {tx('أو إعلان راعي مباشر (يظهر عندما لا يكون AdSense مفعلاً):', 'Direct Sponsor Banner (shown when AdSense slot is empty):')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              placeholder={tx('اسم الجهة الراعية', 'Sponsor Name')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
            />
            <input
              type="text"
              value={sponsorTitle}
              onChange={(e) => setSponsorTitle(e.target.value)}
              placeholder={tx('عنوان الإعلان المباشر', 'Sponsor Headline')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
            />
            <input
              type="url"
              dir="ltr"
              value={sponsorUrl}
              onChange={(e) => setSponsorUrl(e.target.value)}
              placeholder="https://sponsor-website.com"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-left"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={sponsorDescription}
              onChange={(e) => setSponsorDescription(e.target.value)}
              placeholder={tx('وصف قصير للإعلان...', 'Short sponsor description...')}
              className="md:col-span-2 w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={sponsorCta}
              onChange={(e) => setSponsorCta(e.target.value)}
              placeholder={tx('نص الزر (مثال: اكتشف العرض)', 'CTA Label (e.g. Learn More)')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
            />
          </div>
        </div>

        {adErrorMsg && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold text-center">{adErrorMsg}</div>
        )}
        {adSavedMsg && (
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold text-center">{adSavedMsg}</div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingAds}
            className="px-6 py-3 rounded-2xl bg-[#C89B3C] text-slate-950 font-black text-xs hover:bg-[#b58a32] transition disabled:opacity-50 shadow-md"
          >
            {savingAds ? tx('جاري الحفظ...', 'Saving...') : tx('حفظ إعدادات الإعلانات والرعاة', 'Save Ad & Sponsor Settings')}
          </button>
        </div>
      </form>

      {/* Personal Bank Account & InstaPay Configuration Form */}
      <form
        onSubmit={handleSaveBankSettings}
        className="bg-white dark:bg-[#122625] rounded-3xl p-6 border-2 border-[#0F5C5A]/30 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#C89B3C]" />
              <span>{tx('إعدادات حسابك البنكي وإنستاباي (استقبال الأموال من مصر والوطن العربي)', 'Personal Bank, SWIFT & InstaPay Settings')}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">
              {tx(
                'أدخل بيانات حسابك الشخصي (إنستاباي لمصر + الآيبان ورمز SWIFT للتحويلات من السعودية والخليج وجميع الدول العربية).',
                'Enter your personal bank details (InstaPay for Egypt + IBAN & SWIFT for transfers across Saudi Arabia, GCC & all Arab countries).'
              )}
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-[11px] font-black ${
            overview.deploymentReadiness?.directBankConfigured
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-amber-100 text-amber-900'
          }`}>
            {overview.deploymentReadiness?.directBankConfigured
              ? tx('مفعّل ويظهر للعملاء', 'Active at Checkout')
              : tx('بانتظار إدخال بياناتك', 'Setup Needed')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('اسم البنك *', 'Bank Name *')}
            </label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder={tx('مثال: البنك الأهلي المصري / CIB / بنك مصر', 'e.g. NBE / CIB / Banque Misr')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('الاسم الكامل لصاحب الحساب *', 'Account Holder Name *')}
            </label>
            <input
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder={tx('الاسم المسجل في البنك', 'Legal full name on account')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('عنوان إنستاباي (IPA أو رقم الموبايل)', 'InstaPay Handle (IPA or Mobile #)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={instapayHandle}
              onChange={(e) => setInstapayHandle(e.target.value)}
              placeholder="name@instapay / +2010xxxxxxxx"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('رقم الآيبان الدولي (IBAN)', 'International IBAN')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="EG... / SA... / AE..."
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('رمز السويفت الدولي (SWIFT / BIC للتحويل من الخارج)', 'SWIFT / BIC Code (For GCC & Arab wires)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={swiftCode}
              onChange={(e) => setSwiftCode(e.target.value)}
              placeholder="e.g. NBEGEGCX / CIBEEGCX"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div>
            <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
              {tx('رقم الحساب البنكي (اختياري)', 'Bank Account Number (Optional)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="000000000000"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-left"
            />
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {tx('إظهار التحويل للعملاء', 'Enable for Customers')}
              </span>
              <input
                type="checkbox"
                checked={directTransferEnabled}
                onChange={(e) => setDirectTransferEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#0F5C5A]"
              />
            </label>
          </div>
        </div>

        {bankErrorMsg && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold text-center">{bankErrorMsg}</div>
        )}
        {bankSavedMsg && (
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold text-center">{bankSavedMsg}</div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingBank}
            className="px-6 py-3 rounded-2xl bg-[#0F5C5A] text-white font-black text-xs hover:bg-[#157A77] transition disabled:opacity-50 shadow-md"
          >
            {savingBank ? tx('جاري الحفظ...', 'Saving...') : tx('حفظ بيانات الحساب الشخصي', 'Save Personal Bank Details')}
          </button>
        </div>
      </form>

      {/* Pending Personal Bank / InstaPay Transfers Review Queue */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-[#C89B3C]/40 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Landmark className="w-5 h-5 text-[#C89B3C]" />
            <span>
              {tx('طلبات التحويل البنكي الشخصي / إنستاباي بانتظار المراجعة', 'Pending Personal Bank / InstaPay Transfers')}
            </span>
          </h3>
          {pendingTransfers.length > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
              {pendingTransfers.length}
            </span>
          )}
        </div>

        {pendingTransfers.length === 0 ? (
          <p className="text-xs text-slate-500 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
            {tx(
              'لا توجد تحويلات بنكية أو إنستاباي بانتظار التأكيد حالياً.',
              'No direct bank or InstaPay transfers awaiting verification right now.'
            )}
          </p>
        ) : (
          <div className="space-y-3">
            {pendingTransfers.map((tr) => {
              let proof: any = null;
              try {
                proof = tr.metadata_json ? JSON.parse(tr.metadata_json)?.transferProof : null;
              } catch {
                proof = null;
              }
              return (
                <div
                  key={tr.id}
                  className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-slate-900 dark:text-white">{tr.user_name || tr.user_email}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#0F5C5A] text-white text-[10px] font-bold uppercase">
                        {tr.method === 'instapay' ? 'InstaPay' : tx('تحويل بنكي', 'Bank Transfer')}
                      </span>
                      <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                        {(tr.total_halalas / 100).toFixed(2)} {currencyLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {tr.source_type === 'subscription'
                        ? tx(`ترقية باقة (${tr.reference_id.toUpperCase()})`, `Plan Upgrade (${tr.reference_id.toUpperCase()})`)
                        : tx('حجز جلسة استشارية', 'Consultation Booking')}
                      {' • '}
                      {tx('المرجع:', 'Ref:')} <span className="font-mono font-bold">{proof?.senderReference || tr.provider_payment_id || '-'}</span>
                      {proof?.senderNameOrPhone ? ` • ${tx('المحوّل:', 'Sender:')} ${proof.senderNameOrPhone}` : ''}
                    </p>
                    {proof?.notes && (
                      <p className="text-[11px] text-slate-500">{tx('ملاحظات:', 'Notes:')} {proof.notes}</p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {new Date(tr.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyTransferId === tr.id}
                      onClick={() => handleBankTransferDecision(tr.id, 'approve')}
                      className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-extrabold hover:bg-[#157A77] transition disabled:opacity-50"
                    >
                      {tx('تأكيد الاستلام والتفعيل', 'Confirm & Activate')}
                    </button>
                    <button
                      type="button"
                      disabled={busyTransferId === tr.id}
                      onClick={() => handleBankTransferDecision(tr.id, 'reject')}
                      className="px-4 py-2 rounded-xl bg-rose-100 text-rose-800 text-xs font-extrabold hover:bg-rose-200 transition disabled:opacity-50"
                    >
                      {tx('رفض', 'Reject')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Deployment & Live Payment Gateway Readiness (Read-only) */}
      {overview.deploymentReadiness && (() => {
        const dr = overview.deploymentReadiness;
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const webhookUrl = `${origin}/api/payments/webhook`;
        const redirectUrl = `${origin}/?payment_verify=1`;
        const applePayUrl = `${origin}/.well-known/apple-developer-merchantid-domain-association`;

        const checks = [
          {
            label: tx('التحويل البنكي الشخصي / إنستاباي', 'Personal Bank / InstaPay Direct Transfer'),
            ok: Boolean(dr.directBankConfigured),
            hint: dr.directBankConfigured
              ? tx('مفعّل ومهيأ لاستقبال الأموال مباشرة على حسابك الشخصي', 'Configured to receive payments directly into your personal bank account')
              : tx('أدخل بيانات حسابك الشخصي أو إنستاباي من تبويب دفتر التسويات', 'Configure your personal bank / InstaPay details in the Payouts tab')
          },
          {
            label: tx('مفاتيح البوابة الحية (Kashier / Moyasar / Tap)', 'Live Card Gateway Keys (Kashier / Moyasar / Tap)'),
            ok: dr.hasLiveKeys,
            hint: dr.hasLiveKeys
              ? `${tx('مفعل', 'Active')} (${dr.provider.toUpperCase()}${dr.provider === 'kashier' && dr.kashierMode ? ` - ${dr.kashierMode}` : ''})`
              : tx('يعمل حالياً بالوضع التجريبي للبطاقات (Sandbox)', 'Cards currently in Sandbox mode')
          },
          {
            label: tx('بيانات ربط Kashier المطلوبة', 'Kashier Merchant Credentials'),
            ok: Boolean(dr.hasKashierMerchantId && dr.hasKashierApiKey && dr.hasKashierSecretKey),
            hint: `Merchant ID: ${dr.hasKashierMerchantId ? '✓' : '—'} | API Key: ${dr.hasKashierApiKey ? '✓' : '—'} | Secret Key: ${dr.hasKashierSecretKey ? '✓' : '—'}`
          },
          {
            label: tx('توقيع حماية الويب هوك (PAYMENT_WEBHOOK_SECRET)', 'Webhook Secret (PAYMENT_WEBHOOK_SECRET)'),
            ok: dr.hasWebhookSecret,
            hint: dr.hasWebhookSecret ? tx('مهيأ', 'Configured') : tx('اختياري - يوصى بتعيينه عند النشر', 'Optional - recommended in production')
          },
          {
            label: tx('مفتاح تشفير الجلسات (SESSION_SECRET)', 'Session Encryption Secret (SESSION_SECRET)'),
            ok: dr.hasCustomSessionSecret,
            hint: dr.hasCustomSessionSecret ? tx('مفتاح مخصص مهيأ', 'Custom key configured') : tx('يستخدم مفتاح الخادم الافتراضي', 'Using default server key')
          },
          {
            label: tx('رابط النطاق الرسمي (APP_URL)', 'Official Domain URL (APP_URL)'),
            ok: dr.hasAppUrl,
            hint: dr.hasAppUrl ? tx('مهيأ لإعادة التوجيه الآمن', 'Configured for secure redirects') : tx('يُستنتج تلقائياً من ترويسات الخادم', 'Auto-inferred from request headers')
          },
          {
            label: tx('مسار قاعدة البيانات الدائمة (DB_PATH)', 'Persistent Database Path (DB_PATH)'),
            ok: dr.hasCustomDbPath,
            hint: dr.dbPath
          },
          {
            label: tx('توثيق نطاق Apple Pay', 'Apple Pay Domain Verification'),
            ok: dr.hasApplePayVerification,
            hint: dr.hasApplePayVerification ? tx('ملف التوثيق متاح', 'Verification file active') : tx('غير مضاف بعد (APPLE_PAY_DOMAIN_ASSOCIATION)', 'Not added yet')
          }
        ];

        const endpoints = [
          { key: 'webhook', label: tx('رابط Webhook لإشعارات الدفع', 'Webhook URL for Payment Notifications'), url: webhookUrl },
          { key: 'redirect', label: tx('رابط العودة بعد الدفع (Redirect URL)', 'Post-Payment Redirect URL'), url: redirectUrl },
          { key: 'applepay', label: tx('مسار توثيق نطاق Apple Pay', 'Apple Pay Domain Verification Route'), url: applePayUrl }
        ];

        return (
          <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0F5C5A] dark:text-[#C89B3C]" />
                  <span>{tx('جاهزية النشر وبوابة الدفع الحية', 'Deployment & Payment Gateway Readiness')}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {tx(
                    'مؤشرات حالة التحويل البنكي الشخصي ومتغيرات بوابات الدفع في الخادم.',
                    'Status of direct personal bank/InstaPay transfers and server payment environment variables.'
                  )}
                </p>
              </div>
              <span className={`self-start sm:self-center text-[11px] font-extrabold px-3 py-1 rounded-full ${
                dr.hasLiveKeys || dr.directBankConfigured
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
              }`}>
                {dr.directBankConfigured && !dr.hasLiveKeys
                  ? tx('التحويل البنكي الشخصي / إنستاباي مفعّل', 'Personal Bank / InstaPay Active')
                  : dr.provider === 'kashier'
                    ? `Kashier (${dr.kashierMode === 'test' ? tx('اختباري', 'Test') : tx('حي', 'Live')})`
                    : dr.provider === 'moyasar'
                      ? 'Moyasar'
                      : dr.provider === 'tap'
                        ? 'Tap Payments'
                        : 'Sandbox'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {checks.map((item) => (
                <div
                  key={item.label}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5"
                >
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 break-all">{item.hint}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-[#C89B3C]" />
                <span>{tx('الروابط الجاهزة للربط في لوحة التاجر (Webhook & Redirects):', 'Merchant Callback Endpoints (Webhook & Redirects):')}</span>
              </p>
              <div className="grid grid-cols-1 gap-2">
                {endpoints.map((ep) => (
                  <div
                    key={ep.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">{ep.label}</span>
                      <code dir="ltr" className="block text-xs font-mono text-[#0F5C5A] dark:text-[#C89B3C] truncate">
                        {ep.url}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(ep.key, ep.url)}
                      className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#0F5C5A] transition"
                    >
                      {copiedKey === ep.key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{tx('تم النسخ', 'Copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{tx('نسخ الرابط', 'Copy URL')}</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Recent Real Paid Transactions */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#C89B3C]" />
          <span>{tx('أحدث المعاملات المالية المسجلة (Live Payments)', 'Latest Recorded Payments')}</span>
        </h3>

        <div className="overflow-x-auto">
          <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                <th className="py-2">{tx('رقم الفاتورة', 'Invoice #')}</th>
                <th className="py-2">{tx('المشترك', 'Subscriber')}</th>
                <th className="py-2">{tx('المصدر', 'Source')}</th>
                <th className="py-2">{tx('وسيلة الدفع', 'Method')}</th>
                <th className="py-2">{tx('البوابة', 'Provider')}</th>
                <th className="py-2">{tx('الإجمالي (شامل الضريبة)', 'Total (incl. VAT)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {overview.recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs font-bold text-slate-500">
                    {tx('لا توجد معاملات مدفوعة مسجلة بعد.', 'No paid transactions recorded yet.')}
                  </td>
                </tr>
              ) : (
                overview.recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">{p.invoice_number}</td>
                    <td className="py-2.5 font-bold">{p.user_name || tx('مستفيد', 'Member')}</td>
                    <td className="py-2.5">
                      {p.source_type === 'subscription'
                        ? tx(`اشتراك (${p.reference_id.toUpperCase()})`, `Subscription (${p.reference_id.toUpperCase()})`)
                        : p.source_type === 'consultation'
                          ? tx('حجز استشارة (عمولة 20%)', 'Consultation (20% fee)')
                          : tx('عقد شركات B2B', 'B2B Contract')}
                    </td>
                    <td className="py-2.5 uppercase font-mono">{p.method}</td>
                    <td className="py-2.5 font-mono text-[11px]">{p.provider}</td>
                    <td className="py-2.5 font-mono font-black text-emerald-600">
                      {(p.total_halalas / 100).toLocaleString()} {currencyLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consultant Applications Approval Queue */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
          {tx('طلبات انضمام المستشارين الجدد قيد التدقيق:', 'Pending Consultant Applications:')}
        </h3>

        {overview.pendingConsultants.length > 0 ? (
          <div className="space-y-3">
            {overview.pendingConsultants.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{p.name}</h4>
                  <p className="text-[11px] text-slate-400">{p.title}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDecision(p.id, 'approve')}
                    className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold hover:bg-[#157A77] transition"
                  >
                    {tx('اعتماد حسابه', 'Approve')}
                  </button>
                  <button
                    onClick={() => handleDecision(p.id, 'reject')}
                    className="px-4 py-2 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold hover:bg-rose-200 transition"
                  >
                    {tx('رفض', 'Reject')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
            {tx('لا يوجد طلبات انضمام معلقة حالياً.', 'No pending consultant applications at the moment.')}
          </p>
        )}
      </div>
    </div>
  );
};
