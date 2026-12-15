import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  Sparkles,
  Crown,
  ShieldCheck,
  TrendingUp,
  Building2,
  Zap,
  Check,
  Receipt,
  DollarSign,
  Users,
  BarChart2,
  PieChart as PieChartIcon,
  Activity,
  Landmark,
  Clock,
  Megaphone,
  Mail,
  Bot
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { formatApiError, apiFetch } from '../utils/authToken';
import { SPECIALIZED_AI_MODELS } from '../data/aiModels';
import { AdSlot, invalidateAdConfigCache } from './AdSlot';

interface MonetizationModuleProps {
  user: User;
  onUpdateUser?: (updated: User) => void;
  onRequireAuth?: () => void;
}

const CustomTooltip = ({ active, payload, label, currencyLabel }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 text-white p-3 rounded-2xl shadow-xl border border-slate-700 text-xs space-y-1.5">
        <p className="font-black text-[#C89B3C] border-b border-slate-700/80 pb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center justify-between gap-4 font-bold">
            <span style={{ color: entry.color }}>{entry.name}:</span>
            <span className="font-mono text-emerald-400">
              {Number(entry.value).toLocaleString()} {entry.unit || currencyLabel}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const MonetizationModule: React.FC<MonetizationModuleProps> = ({
  user
}) => {
  const { lang, isAr, tx } = useLanguage();
  const isAdmin = user.role === 'admin';
  const currencyLabel = tx('ج.م', 'EGP');

  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'pricing' | 'ads' | 'payouts'>(
    isAdmin ? 'ads' : 'pricing'
  );

  // User personal invoices & pending transfers (from optional live human consultations)
  const [myInvoices, setMyInvoices] = useState<any[]>([]);
  const [myPendingTransfers, setMyPendingTransfers] = useState<any[]>([]);

  // Admin live SQLite data & Personal Bank Settings
  const [adminData, setAdminData] = useState<any>(null);
  const [bankName, setBankName] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [iban, setIban] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [instapayHandle, setInstapayHandle] = useState('');
  const [directTransferEnabled, setDirectTransferEnabled] = useState(true);
  const [payoutSchedule, setPayoutSchedule] = useState<'weekly' | 'monthly'>('weekly');
  const [isBankSaved, setIsBankSaved] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [payoutMessage, setPayoutMessage] = useState<string | null>(null);
  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);

  // Ads & Sponsors Settings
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
  const [isAdsSaved, setIsAdsSaved] = useState(false);
  const [adsError, setAdsError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin && activeSubTab !== 'pricing') {
      setActiveSubTab('pricing');
    }
  }, [isAdmin, activeSubTab]);

  const fetchPublicAdConfig = async () => {
    try {
      const res = await fetch('/api/ads/config');
      if (res.ok) {
        const data = await res.json();
        if (data?.adSettings?.sponsorEmail) {
          setSponsorEmail(data.adSettings.sponsorEmail);
        }
      }
    } catch {
      // ignore
    }
  };

  const fetchMyInvoices = async () => {
    if (!user.isAuthenticated) return;
    try {
      const res = await apiFetch('/api/payments/my-data');
      if (res.ok) {
        const data = await res.json();
        setMyInvoices(data.invoices || []);
        setMyPendingTransfers(data.pendingTransfers || []);
      }
    } catch {
      // ignore
    }
  };

  const fetchAdminOverview = async () => {
    if (!isAdmin) return;
    try {
      const res = await apiFetch('/api/admin/overview');
      if (res.ok) {
        const data = await res.json();
        setAdminData(data);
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
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchPublicAdConfig();
    fetchMyInvoices();
    if (isAdmin) {
      fetchAdminOverview();
    }
  }, [user.id, user.isAuthenticated, isAdmin]);

  const handleSaveAdSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdsError(null);
    setIsAdsSaved(false);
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
        setAdsError(formatApiError(data, tx('تعذر حفظ إعدادات الإعلانات', 'Could not save ad settings'), lang));
        return;
      }
      invalidateAdConfigCache();
      setIsAdsSaved(true);
      setTimeout(() => setIsAdsSaved(false), 3500);
      fetchAdminOverview();
    } catch {
      setAdsError(tx('تعذر الاتصال بالخادم', 'Server connection error'));
    } finally {
      setSavingAds(false);
    }
  };

  const handleSaveBankSettings = async () => {
    setBankError(null);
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
          directTransferEnabled,
          payoutSchedule
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setBankError(formatApiError(data, tx('تعذر حفظ بيانات الحساب البنكي', 'Could not save bank settings'), lang));
        return;
      }
      setIsBankSaved(true);
      setTimeout(() => setIsBankSaved(false), 3000);
      fetchAdminOverview();
    } catch {
      setBankError(tx('تعذر الاتصال بالخادم', 'Server connection error'));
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
        await fetchAdminOverview();
        await fetchMyInvoices();
      }
    } catch {
      // ignore
    } finally {
      setBusyTransferId(null);
    }
  };

  const handleRequestPayout = async () => {
    try {
      const res = await apiFetch('/api/admin/request-payout', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setPayoutMessage(formatApiError(data, tx('لا يوجد رصيد قابل للتسوية', 'No balance available for settlement'), lang));
      } else {
        setPayoutMessage(
          data.message ||
            tx(
              `تم تسجيل قيد تسوية دفتري بمبلغ ${Number(data.amountSar).toLocaleString()} ج.م (مرجع: ${data.payout.reference}).`,
              `Settlement ledger entry recorded for ${Number(data.amountSar).toLocaleString()} EGP (Ref: ${data.payout.reference}).`
            )
        );
        fetchAdminOverview();
      }
      setTimeout(() => setPayoutMessage(null), 5000);
    } catch {
      // ignore
    }
  };

  const streamPieData = React.useMemo(() => {
    if (!adminData?.streamRows || adminData.streamRows.length === 0) return [];
    const total = adminData.streamRows.reduce((s: number, r: any) => s + r.total_halalas, 0) || 1;
    const mapMeta: Record<string, { label: string; color: string }> = {
      subscription: { label: tx('اشتراكات سابقة', 'Legacy Subscriptions'), color: '#0F5C5A' },
      consultation: { label: tx('جلسات وعمولات الاستشارات (20%)', 'Consultations & Platform Fee (20%)'), color: '#C89B3C' },
      b2b: { label: tx('عقود الرعاية والشركات', 'Sponsorships & B2B'), color: '#10B981' }
    };
    return adminData.streamRows.map((r: any) => ({
      name: mapMeta[r.source_type]?.label || r.source_type,
      value: Math.round((r.total_halalas / total) * 100),
      amount: `${Math.round(r.total_halalas / 100).toLocaleString()} ${currencyLabel}`,
      color: mapMeta[r.source_type]?.color || '#64748B'
    }));
  }, [adminData, isAr]);

  const monthlyChartData = React.useMemo(() => {
    if (!adminData?.monthlyRows || adminData.monthlyRows.length === 0) return [];
    return adminData.monthlyRows.map((row: any) => ({
      month: row.month,
      saas: Math.round((row.saas_halalas || 0) / 100),
      consultations: Math.round((row.consultations_halalas || 0) / 100),
      b2b: Math.round((row.b2b_halalas || 0) / 100)
    }));
  }, [adminData]);

  const methodChartData = React.useMemo(() => {
    if (!adminData?.methodRows || adminData.methodRows.length === 0) return [];
    const labelMap: Record<string, string> = {
      card: tx('بطاقة بنكية', 'Bank Card'),
      wallet: tx('محفظة إلكترونية', 'E-Wallet'),
      applepay: 'Apple Pay',
      mada: tx('مدى', 'Mada'),
      instapay: 'InstaPay',
      bank_transfer: tx('تحويل بنكي', 'Bank Transfer')
    };
    return adminData.methodRows.map((row: any) => ({
      method: labelMap[row.method] || row.method,
      txCount: row.tx_count || 0,
      totalEgp: Math.round((row.total_halalas || 0) / 100)
    }));
  }, [adminData, isAr]);

  const pendingTransfersQueue = adminData?.pendingBankTransfers || [];

  return (
    <div className="space-y-8 pb-16">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F5C5A] via-[#157A77] to-[#0A4241] text-white p-8 md:p-10 shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,rgba(200,155,60,0.15),transparent_70%)] pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold text-[#C89B3C]">
            <Crown className="w-4 h-4" />
            <span>
              {isAdmin
                ? tx('إدارة الإعلانات والرعاة والأرباح - ميثاق', 'Mithaq Ads, Sponsors & Revenue Admin')
                : tx('منصة ميثاق المجانية بالكامل • الرعاة والإعلانات', '100% Free Mithaq Platform • Ads & Sponsors')}
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black leading-tight">
            {isAdmin
              ? tx('إدارة Google AdSense والرعاة والحساب البنكي الشخصي', 'Manage Google AdSense, Direct Sponsors & Personal Bank')
              : tx('منصة أسرية خدمية مجانية 100% للوطن العربي', '100% Free Public Family Guidance for the Arab World')}
          </h1>

          <p className="text-sm md:text-base text-slate-100/90 leading-relaxed font-medium">
            {isAdmin
              ? tx(
                  'ربط إعلانات Google AdSense أو الرعاة المباشرين لتمويل الخدمة المجانية، مع متابعة التحويلات البنكية للجلسات الاختيارية.',
                  'Connect Google AdSense or direct sponsors to sustain free family services, alongside optional human consultation revenue.'
                )
              : tx(
                  'جميع أدوات ميثاق وموديلات الذكاء الاصطناعي الأربعة المتخصصة مفتوحة مجاناً للجميع برصيد 30 رسالة يومياً، بدعم من الإعلانات والرعايات المسؤولة.',
                  'All Mithaq tools and 4 specialized AI advisors are open completely free with 30 daily messages, sustained responsibly by ads and sponsors.'
                )}
          </p>

          <div className="pt-1 flex flex-wrap gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{tx('مجانية بالكامل • 30 رسالة ذكاء اصطناعي يومياً', '100% Free • 30 AI Messages Daily')}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ADMIN-ONLY SUB-TAB NAVIGATION */}
      {isAdmin && (
        <div className="flex items-center justify-center border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1">
            <button
              onClick={() => setActiveSubTab('ads')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'ads'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Megaphone className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('إدارة الإعلانات والرعاة (AdSense)', 'Ads & Sponsors (AdSense)')}</span>
            </button>

            <button
              onClick={() => setActiveSubTab('analytics')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'analytics'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BarChart2 className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('تقارير الإيرادات الحية', 'Revenue Analytics')}</span>
            </button>

            <button
              onClick={() => setActiveSubTab('payouts')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'payouts'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Landmark className="w-4 h-4 text-emerald-400" />
              <span>{tx('الحساب البنكي والتحويلات', 'Bank, SWIFT & InstaPay')}</span>
              {pendingTransfersQueue.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#C89B3C] text-slate-950 text-[10px] font-black">
                  {pendingTransfersQueue.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveSubTab('pricing')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'pricing'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('عرض الصفحة العامة والموديلات', 'Public Free View')}</span>
            </button>
          </div>
        </div>
      )}

      {/* ADMIN VIEW: GOOGLE ADSENSE & DIRECT SPONSORS MANAGER */}
      {isAdmin && activeSubTab === 'ads' && (
        <div className="space-y-6 animate-in fade-in">
          <form
            onSubmit={handleSaveAdSettings}
            className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1A19] border-2 border-[#C89B3C]/40 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#C89B3C]" />
                  <span>{tx('إعدادات Google AdSense والرعاة المباشرين', 'Google AdSense & Direct Sponsors Setup')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {tx(
                    'المساحات الإعلانية تظهر بأمان أسفل صفحة البداية، في مكتبة المقالات، قائمة التقييمات، والمكتبة الصوتية — ولا تظهر أبداً داخل محادثات المستشار أو نوافذ الطوارئ.',
                    'Ads appear respectfully below the Start Page grid, Articles, Assessments list, and Audio Library — never inside crisis flows or private AI chat.'
                  )}
                </p>
              </div>
              <label className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-black">
                <span>{adsEnabled ? tx('تفعيل الإعلانات', 'Ads Enabled') : tx('إيقاف الإعلانات', 'Ads Paused')}</span>
                <input
                  type="checkbox"
                  checked={adsEnabled}
                  onChange={(e) => setAdsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5C5A]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  {tx('معرف ناشر Google AdSense (ca-pub-...)', 'Google AdSense Client ID')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={adsenseClientId}
                  onChange={(e) => setAdsenseClientId(e.target.value)}
                  placeholder="ca-pub-0000000000000000"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-left"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  {tx('معرف وحدة البانر (Banner Slot ID)', 'Banner Ad Slot ID')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={adsenseSlotBanner}
                  onChange={(e) => setAdsenseSlotBanner(e.target.value)}
                  placeholder="1234567890"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-left"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  {tx('معرف وحدة البطاقة (Card Slot ID - اختياري)', 'Card Ad Slot ID (Optional)')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={adsenseSlotCard}
                  onChange={(e) => setAdsenseSlotCard(e.target.value)}
                  placeholder="0987654321"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-left"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <h3 className="font-black text-slate-800 dark:text-slate-200">
                {tx('إعلان راعي مباشر (يظهر في حال عدم استخدام AdSense)', 'Direct Sponsor Banner (Fallback when AdSense slots are blank)')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder={tx('اسم الراعي', 'Sponsor Name')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
                />
                <input
                  type="text"
                  value={sponsorTitle}
                  onChange={(e) => setSponsorTitle(e.target.value)}
                  placeholder={tx('عنوان الحملة الإعلانية', 'Sponsor Headline')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
                />
                <input
                  type="url"
                  dir="ltr"
                  value={sponsorUrl}
                  onChange={(e) => setSponsorUrl(e.target.value)}
                  placeholder="https://sponsor-link.com"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-left"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={sponsorDescription}
                  onChange={(e) => setSponsorDescription(e.target.value)}
                  placeholder={tx('وصف مختصر عن خدمة أو منتج الراعي...', 'Short sponsor description...')}
                  className="md:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="text"
                  value={sponsorCta}
                  onChange={(e) => setSponsorCta(e.target.value)}
                  placeholder={tx('نص الزر (مثال: تصفح العرض)', 'CTA Button (e.g. Visit Sponsor)')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={sponsorBadge}
                  onChange={(e) => setSponsorBadge(e.target.value)}
                  placeholder={tx('شارة الراعي (مثال: شريك الأسرة)', 'Sponsor Badge (e.g. Official Partner)')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={sponsorEmail}
                  onChange={(e) => setSponsorEmail(e.target.value)}
                  placeholder="mhenedy87@gmail.com"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-left"
                />
              </div>
            </div>

            {adsError && (
              <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold text-center">{adsError}</div>
            )}
            {isAdsSaved && (
              <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold text-center">
                {tx('تم حفظ إعدادات الإعلانات والرعاة وتحديثها على المنصة!', 'Ad & Sponsor settings saved!')}
              </div>
            )}

            <button
              type="submit"
              disabled={savingAds}
              className="px-6 py-3 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-xs transition shadow-md disabled:opacity-50"
            >
              {savingAds ? tx('جاري الحفظ...', 'Saving...') : tx('حفظ ونشر إعدادات الإعلانات', 'Save & Publish Ad Settings')}
            </button>
          </form>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 block">
              {tx('معاينة حية لمساحة الإعلان كما يراها الزوار:', 'Live Visitor Preview of Ad Placement:')}
            </span>
            <AdSlot variant="banner" />
          </div>
        </div>
      )}

      {/* VIEW 1 (ADMIN ONLY): LIVE REVENUE ANALYTICS */}
      {isAdmin && activeSubTab === 'analytics' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('إجمالي الإيرادات المسجلة', 'Total Recorded Revenue')}</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {(adminData?.kpis?.totalRevenueSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('صافي دخل/عمولات المنصة', 'Net Platform Revenue')}</span>
                <Activity className="w-4 h-4 text-[#C89B3C]" />
              </div>
              <div className="text-2xl font-black text-[#0F5C5A] dark:text-[#C89B3C] font-mono">
                {(adminData?.kpis?.totalCommissionSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('الرصيد المتاح للتسوية', 'Available Settlement Balance')}</span>
                <DollarSign className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {(adminData?.kpis?.availablePayoutSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('المستخدمون المسجلون', 'Registered Users')}</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 font-mono">
                {adminData?.kpis?.usersTotal ?? 0}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0F5C5A]" />
                <span>{tx('تطور الإيرادات الشهرية الفعلية', 'Monthly Revenue Trend')}</span>
              </h3>
              {monthlyChartData.length === 0 ? (
                <div className="h-[240px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 text-xs font-bold text-slate-500 text-center p-6">
                  {tx('لا توجد معاملات مدفوعة مسجلة بعد.', 'No paid transactions recorded yet.')}
                </div>
              ) : (
                <div className="w-full h-[260px]" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip currencyLabel={currencyLabel} />} />
                      <Legend />
                      <Area type="monotone" dataKey="consultations" name={tx('الاستشارات', 'Consultations')} stackId="1" stroke="#C89B3C" fill="#C89B3C" fillOpacity={0.6} />
                      <Area type="monotone" dataKey="b2b" name={tx('رعايات', 'Sponsors')} stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('توزيع مصادر الإيرادات', 'Revenue Streams Breakdown')}</span>
              </h3>
              {streamPieData.length === 0 ? (
                <div className="h-[240px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 text-xs font-bold text-slate-500 text-center p-6">
                  {tx('لا توجد بيانات توزيع بعد.', 'No breakdown data yet.')}
                </div>
              ) : (
                <>
                  <div className="w-full h-[200px]" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie data={streamPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                          {streamPieData.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {streamPieData.map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span>{item.name}</span>
                        </div>
                        <span className="font-mono text-emerald-600">{item.amount} ({item.value}%)</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {methodChartData.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-blue-600" />
                <span>{tx('نشاط وسائل الدفع', 'Payment Methods Activity')}</span>
              </h3>
              <div className="w-full h-[240px]" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={methodChartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="method" tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip currencyLabel={currencyLabel} />} />
                    <Legend />
                    <Bar dataKey="totalEgp" name={tx('الإجمالي (ج.م)', 'Total (EGP)')} fill="#0F5C5A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="txCount" name={tx('عدد العمليات', 'Transactions')} fill="#C89B3C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2 (ADMIN ONLY): PERSONAL BANK SETTINGS, INSTAPAY & TRANSFERS QUEUE */}
      {isAdmin && activeSubTab === 'payouts' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-[#C89B3C]/40 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('طلبات التحويل البنكي / إنستاباي للجلسات الاختيارية', 'Pending Bank & InstaPay Transfers')}</span>
              </h3>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                {pendingTransfersQueue.length}
              </span>
            </div>

            {pendingTransfersQueue.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 dark:bg-white/5">
                {tx('لا توجد تحويلات بانتظار المراجعة حالياً.', 'No pending transfers at the moment.')}
              </p>
            ) : (
              <div className="space-y-3">
                {pendingTransfersQueue.map((tr: any) => {
                  let proof: any = null;
                  try {
                    proof = tr.metadata_json ? JSON.parse(tr.metadata_json)?.transferProof : null;
                  } catch {
                    proof = null;
                  }
                  return (
                    <div
                      key={tr.id}
                      className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-slate-900 dark:text-white">{tr.user_name || tr.user_email}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#0F5C5A] text-white text-[10px] font-bold">
                            {tr.method === 'instapay' ? 'InstaPay' : tx('تحويل بنكي', 'Bank Transfer')}
                          </span>
                          <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                            {(tr.total_halalas / 100).toFixed(2)} {currencyLabel}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">
                          {tx('مرجع التحويل:', 'Ref:')} <span className="font-mono font-bold">{proof?.senderReference || tr.provider_payment_id || '-'}</span>
                          {proof?.senderNameOrPhone ? ` • ${tx('المحوّل:', 'Sender:')} ${proof.senderNameOrPhone}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyTransferId === tr.id}
                          onClick={() => handleBankTransferDecision(tr.id, 'approve')}
                          className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white font-extrabold hover:bg-[#157A77] transition disabled:opacity-50"
                        >
                          {tx('تأكيد الاستلام', 'Confirm')}
                        </button>
                        <button
                          type="button"
                          disabled={busyTransferId === tr.id}
                          onClick={() => handleBankTransferDecision(tr.id, 'reject')}
                          className="px-4 py-2 rounded-xl bg-rose-100 text-rose-800 font-extrabold hover:bg-rose-200 transition disabled:opacity-50"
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('بيانات حسابك البنكي وإنستاباي (مصر والوطن العربي)', 'Personal Bank, SWIFT & InstaPay Settings')}</span>
              </h3>

              <div className="space-y-3 text-xs">
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder={tx('اسم البنك (مثال: البنك الأهلي المصري / CIB)', 'Bank Name')}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                />
                <input
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder={tx('الاسم الكامل لصاحب الحساب', 'Account Holder Name')}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={instapayHandle}
                  onChange={(e) => setInstapayHandle(e.target.value)}
                  placeholder="name@instapay or +2010xxxxxxxx"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="IBAN (EG... / SA...)"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={swiftCode}
                    onChange={(e) => setSwiftCode(e.target.value)}
                    placeholder="SWIFT / BIC"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder={tx('رقم الحساب', 'Account #')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                  />
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {tx('إظهار التحويل المباشر لحجز المستشارين', 'Enable Direct Transfer for Optional Consultations')}
                  </span>
                  <input
                    type="checkbox"
                    checked={directTransferEnabled}
                    onChange={(e) => setDirectTransferEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5C5A]"
                  />
                </label>

                {bankError && (
                  <div className="p-2.5 rounded-xl bg-rose-100 text-rose-800 font-bold text-center">{bankError}</div>
                )}
                {isBankSaved && (
                  <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-center">
                    {tx('تم حفظ بيانات حسابك الشخصي بنجاح!', 'Personal bank settings saved!')}
                  </div>
                )}
                {payoutMessage && (
                  <div className="p-2.5 rounded-xl bg-amber-100 text-amber-950 font-bold text-center">{payoutMessage}</div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveBankSettings}
                    className="flex-1 py-3 rounded-2xl bg-[#0F5C5A] text-white font-extrabold hover:bg-[#157A77] transition"
                  >
                    {tx('حفظ بيانات الحساب الشخصي', 'Save Bank Details')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestPayout}
                    className="py-3 px-4 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{tx('تسجيل قيد تسوية', 'Record Settlement')}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <span>{tx('سجل التسويات المحاسبية', 'Settlement Ledger')}</span>
              </h3>
              {(adminData?.payouts || []).length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-white/5 text-center text-xs font-bold text-slate-500">
                  {tx('لا توجد قيود تسوية مسجلة بعد.', 'No settlement records yet.')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                        <th className="py-2">{tx('المرجع', 'Reference')}</th>
                        <th className="py-2">{tx('التاريخ', 'Date')}</th>
                        <th className="py-2">{tx('المبلغ', 'Amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(adminData?.payouts || []).map((po: any) => (
                        <tr key={po.id}>
                          <td className="py-2.5 font-mono text-[11px]">{po.reference}</td>
                          <td className="py-2.5">{po.created_at}</td>
                          <td className="py-2.5 font-mono font-bold text-emerald-600">{Number(po.amount_sar).toLocaleString()} {currencyLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3 (PUBLIC USER & ADMIN): 100% FREE PLATFORM, 4 AI MODELS & SPONSORSHIPS */}
      {activeSubTab === 'pricing' && (
        <div className="space-y-8 animate-in fade-in">
          {/* 4 Specialized AI Advisors Showcase */}
          <div className="space-y-4">
            <div className="text-center space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-black">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{tx('مفتوحة مجاناً بالكامل • 30 رسالة يومياً', '100% Free Access • 30 Messages Daily')}</span>
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                {tx('موديلات الذكاء الاصطناعي المتخصصة في ميثاق', 'Specialized AI Advisor Modules in Mithaq')}
              </h2>
              <p className="text-xs text-slate-500 max-w-2xl mx-auto">
                {tx(
                  'كل جانب من جوانب الأسرة له موديل ذكاء اصطناعي مدرب خصيصاً لإرشاده بدقة، وجميع الوحدات والتقييمات والأكاديمية مفتوحة مجاناً بدون أي اشتراك مدفوع.',
                  'Each aspect of family life has a dedicated AI specialist, and all tools, assessments, dialogue analysis, and courses are completely free.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SPECIALIZED_AI_MODELS.map((model) => (
                <div
                  key={model.id}
                  className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] text-[10px] font-black">
                      <Bot className="w-3.5 h-3.5" />
                      <span>{isAr ? model.badgeAr : model.badgeEn}</span>
                    </span>
                    <span className="text-[11px] font-black text-emerald-600">{tx('مجاناً 100%', '100% Free')}</span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {isAr ? model.titleAr : model.titleEn}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {isAr ? model.descriptionAr : model.descriptionEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Live AdSlot Preview */}
          <AdSlot variant="banner" />

          {/* Sponsorship & Ethical Advertising Partner Info */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1A19] border-2 border-[#C89B3C]/40 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C89B3C]/20 text-[#0F5C5A] dark:text-[#C89B3C] text-[11px] font-black">
                <Megaphone className="w-3.5 h-3.5" />
                <span>{tx('أعلن معنا • رعاية المنصة الخدمية', 'Advertise With Us • Platform Sponsorship')}</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tx('ساهم في إبقاء منصة ميثاق مجانية لكل أسرة عربية', 'Partner With Mithaq to Keep Family Care Free')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> {tx('ظهور راقٍ في الصفحات التثقيفية وصفحة البداية', 'Clean visibility across Start Page, Articles & Audio')}</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> {tx('دعم كامل لإعلانات Google AdSense والرعاة المباشرين', 'Google AdSense & Direct Sponsor banner support')}</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> {tx('جمهور مستهدف من الأسر في مصر والخليج والوطن العربي', 'Arab families across Egypt, GCC & MENA')}</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> {tx('تلتزم الإعلانات بالذوق العام والقيم الأسرية', 'Family-safe, ethical advertising standards')}</div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 space-y-3 text-center">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                {tx('للتعاقد الإعلاني أو الرعاية الرسمية:', 'For Advertising & Sponsorship Inquiries:')}
              </p>
              <p dir="ltr" className="text-xs font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                {sponsorEmail || 'mhenedy87@gmail.com'}
              </p>
              <a
                href={`mailto:${sponsorEmail || 'mhenedy87@gmail.com'}?subject=${encodeURIComponent(
                  isAr ? 'طلب حجز مساحة إعلانية في منصة ميثاق' : 'Mithaq Sponsorship Inquiry'
                )}`}
                className="w-full py-3 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-xs flex items-center justify-center gap-2 transition shadow-md"
              >
                <Mail className="w-4 h-4 text-[#C89B3C]" />
                <span>{tx('تواصل لإضافة إعلانك الآن', 'Contact to Sponsor')}</span>
              </a>
            </div>
          </div>

          {/* Pending Direct Bank Transfers Banner (if user booked an optional live consultant session) */}
          {user.isAuthenticated && myPendingTransfers.length > 0 && (
            <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
              <h3 className="font-extrabold text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{tx('حالة تحويلات الجلسات الاستشارية الخاصة بك', 'Your Live Consultation Transfers')}</span>
              </h3>
              <div className="space-y-2">
                {myPendingTransfers.map((tr) => (
                  <div key={tr.id} className="p-3 rounded-2xl bg-white dark:bg-[#0B1A19] border border-amber-200/70 dark:border-amber-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold">{tx('حجز جلسة استشارية', 'Consultation')}</span>
                      <span className="text-slate-400 mx-2">•</span>
                      <span className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                        {(tr.total_halalas / 100).toFixed(2)} {currencyLabel}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                      {tr.status === 'rejected'
                        ? tx('مرفوض - يرجى المراجعة', 'Rejected')
                        : tx('قيد المراجعة', 'Awaiting Verification')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* USER PERSONAL INVOICES SECTION */}
          {user.isAuthenticated && myInvoices.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('سجل فواتيرك السابقة', 'Your Past Invoices')}</span>
              </h3>
              <div className="overflow-x-auto">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                      <th className="py-2">{tx('رقم الفاتورة', 'Invoice #')}</th>
                      <th className="py-2">{tx('الخدمة', 'Service')}</th>
                      <th className="py-2">{tx('الإجمالي', 'Total')}</th>
                      <th className="py-2">{tx('التاريخ', 'Date')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">{inv.invoice_number}</td>
                        <td className="py-2.5 font-bold">
                          {inv.source_type === 'subscription'
                            ? tx('عضوية ميثاق', 'Mithaq Plan')
                            : tx('حجز جلسة استشارية', 'Consultation Booking')}
                        </td>
                        <td className="py-2.5 font-mono font-black text-emerald-600">{(inv.total_halalas / 100).toFixed(2)} {currencyLabel}</td>
                        <td className="py-2.5 text-slate-500">{new Date(inv.paid_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
