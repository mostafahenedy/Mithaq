import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle,
  Sparkles,
  Crown,
  ShieldCheck,
  TrendingUp,
  Building2,
  Zap,
  Check,
  Lock,
  Receipt,
  DollarSign,
  Users,
  Video,
  Printer,
  BarChart2,
  PieChart as PieChartIcon,
  Activity,
  Landmark,
  Copy,
  Clock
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
import { User, SubscriptionTier } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { SUPPORTED_CURRENCIES, SupportedCurrency } from '../utils/currency';
import { formatApiError, apiFetch } from '../utils/authToken';

interface MonetizationModuleProps {
  user: User;
  onUpdateUser?: (updated: User) => void;
  onRequireAuth?: () => void;
}

interface DirectBankConfig {
  enabled: boolean;
  isConfigured: boolean;
  bankName: string;
  accountHolder: string;
  iban: string;
  accountNumber: string;
  swiftCode?: string;
  instapayHandle: string;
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
  user,
  onUpdateUser,
  onRequireAuth
}) => {
  const { lang, isAr, tx, currency, setCurrency, formatPrice } = useLanguage();
  const isAdmin = user.role === 'admin';
  const currencyLabel = tx('ج.م', 'EGP');

  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'pricing' | 'payouts'>(isAdmin ? 'analytics' : 'pricing');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>('plus');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'mada' | 'applepay' | 'card' | 'wallet' | 'instapay' | 'bank_transfer'>('card');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [invoiceDetails, setInvoiceDetails] = useState<any>(null);

  // Direct Personal Bank / InstaPay Checkout Step 2
  const [directTransferData, setDirectTransferData] = useState<{
    paymentId: string;
    bankDetails: DirectBankConfig;
    summary: { description: string; subtotalEgp: number; vatEgp: number; totalEgp: number };
  } | null>(null);
  const [senderReference, setSenderReference] = useState('');
  const [senderNameOrPhone, setSenderNameOrPhone] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [isDirectSubmitted, setIsDirectSubmitted] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [gatewayConfig, setGatewayConfig] = useState<{
    provider: string;
    hasLiveKeys: boolean;
    currency?: string;
    vatRate?: number;
    exchangeRate?: number;
    directBankTransfer?: DirectBankConfig;
  }>({
    provider: 'sandbox',
    hasLiveKeys: false,
    currency: 'EGP',
    vatRate: 0.14,
    exchangeRate: 1
  });

  // User personal invoices & pending transfers
  const [myInvoices, setMyInvoices] = useState<any[]>([]);
  const [myPendingTransfers, setMyPendingTransfers] = useState<any[]>([]);

  // Admin live SQLite data & Personal Bank Settings (empty by default, no placeholder IBAN)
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

  useEffect(() => {
    if (!isAdmin && activeSubTab !== 'pricing') {
      setActiveSubTab('pricing');
    }
  }, [isAdmin, activeSubTab]);

  const fetchPaymentConfig = () => {
    fetch('/api/payments/config')
      .then(r => r.json())
      .then(d => {
        setGatewayConfig(d);
        if (d?.directBankTransfer?.isConfigured && !d?.hasLiveKeys) {
          setPaymentMethod('instapay');
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchPaymentConfig();
  }, []);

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
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchMyInvoices();
    if (isAdmin) {
      fetchAdminOverview();
    }
  }, [user.id, user.isAuthenticated, isAdmin]);

  const plans = [
    {
      id: 'free' as SubscriptionTier,
      name: tx('باقة ميثاق الأساسية', 'Mithaq Basic Plan'),
      badge: tx('مجانية دائماً', 'Always Free'),
      priceMonthly: 0,
      priceYearly: 0,
      description: tx(
        'مدخل مناسب لتجربة مستشارك الذكي، سجل الأحداث الأسرية، والمقاييس الأساسية.',
        'Great starting point to experience Your Smart Advisor, Family Timeline, and core psychological assessments.'
      ),
      features: isAr
        ? [
            '5 رسائل يومياً مع مستشارك الذكي',
            'لوحة تحكم الأسرة وسجل المواقف الأسرية',
            'اختبار القياس النفسي الأساسي',
            'حجز الجلسات بالسعر الكامل (بدون خصم)'
          ]
        : [
            '5 daily messages with Your Smart Advisor',
            'Family dashboard & timeline event tracker',
            'Core psychological & family assessments',
            'Standard consultation booking rates'
          ],
      popular: false,
      color: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1A19]'
    },
    {
      id: 'plus' as SubscriptionTier,
      name: tx('باقة ميثاق الذهبية الأسرية', 'Mithaq Family Gold (Plus)'),
      badge: tx('الأكثر طلباً للأسر', 'Most Popular'),
      priceMonthly: 199,
      priceYearly: 1790,
      description: tx(
        'حل متكامل يفتح محادثات مستشارك الذكي غير المحدودة، تحليل المحادثات، ونمط الشريكين.',
        'Complete family toolkit unlocking unlimited Smart Advisor coaching, chat tone analysis, and Couples Mode.'
      ),
      features: isAr
        ? [
            'محادثات غير محدودة 24/7 مع مستشارك الذكي',
            'تحليل نبرة وسياق محادثات الواتساب الأسرية',
            'تفعيل نمط الشريكين (Couples Sync)',
            'ملفات نمو الأبناء المخصصة والتقارير الأسبوعية',
            'خصم 10% على كافة الجلسات الاستشارية المباشرة'
          ]
        : [
            'Unlimited 24/7 AI coaching with Your Smart Advisor',
            'WhatsApp & family dialogue tone analysis',
            'Full Couples Sync Mode access',
            'Personalized child growth profiles & weekly reports',
            '10% discount on all live expert consultations'
          ],
      popular: true,
      color: 'border-[#0F5C5A] ring-2 ring-[#0F5C5A]/30 bg-emerald-50/30 dark:bg-[#0F5C5A]/10'
    },
    {
      id: 'vip' as SubscriptionTier,
      name: tx('باقة السكينة الشاملة', 'Comprehensive Serenity (VIP)'),
      badge: tx('VIP العناية الفائقة', 'VIP All-Access'),
      priceMonthly: 599,
      priceYearly: 5390,
      description: tx(
        'تغطية استشارية متكاملة تدمج الذكاء الاصطناعي مع الجلسات البشرية والأكاديمية.',
        'All-inclusive care uniting 24/7 AI guidance with included live human consultations and Family Academy courses.'
      ),
      features: isAr
        ? [
            'جميع مزايا باقة ميثاق الذهبية الأسرية',
            'جلستان استشاريتان مشمولتان شهرياً بدون رسوم إضافية',
            'أولوية حجز استشارات الطوارئ الفورية',
            'وصول كامل لكافة دورات وشهادات الأكاديمية الأسرية',
            'دعم فني واستشاري مخصص'
          ]
        : [
            'Everything in Mithaq Family Gold (Plus)',
            'Up to 2 live human consultations included monthly',
            'Priority instant emergency consultation booking',
            'Full access to all Family Academy courses & certificates',
            'Dedicated priority support'
          ],
      popular: false,
      color: 'border-[#C89B3C] ring-2 ring-[#C89B3C]/30 bg-amber-50/30 dark:bg-[#C89B3C]/10'
    }
  ];

  const handleCopyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(prev => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const resetCheckoutState = () => {
    setIsCheckoutOpen(false);
    setIsPaidSuccess(false);
    setDirectTransferData(null);
    setIsDirectSubmitted(false);
    setSenderReference('');
    setSenderNameOrPhone('');
    setTransferNotes('');
    setCheckoutError(null);
  };

  const handleSubscribeClick = (planId: SubscriptionTier) => {
    if (planId === 'free') return;
    if (!user.isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setSelectedPlan(planId);
    setCheckoutError(null);
    setIsPaidSuccess(false);
    setDirectTransferData(null);
    setIsDirectSubmitted(false);
    setIsCheckoutOpen(true);
  };

  const vatRate = gatewayConfig.vatRate ?? 0.14;
  const currentPlanObj = plans.find(p => p.id === selectedPlan) || plans[1];
  const rawPrice = billingCycle === 'monthly' ? currentPlanObj.priceMonthly : currentPlanObj.priceYearly;
  const vatAmount = Number((rawPrice * vatRate).toFixed(2));
  const totalPrice = Number((rawPrice + vatAmount).toFixed(2));

  const handleProcessPayment = async () => {
    setIsProcessing(true);
    setCheckoutError(null);
    try {
      const createRes = await apiFetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'subscription',
          referenceId: selectedPlan,
          billingCycle,
          method: paymentMethod
        })
      });

      const createData = await createRes.json();
      if (!createRes.ok) {
        setCheckoutError(formatApiError(createData, tx('تعذر بدء عملية الدفع', 'Could not start payment'), lang));
        return;
      }

      if (createData.mode === 'direct_transfer') {
        setDirectTransferData({
          paymentId: createData.paymentId,
          bankDetails: createData.bankDetails,
          summary: createData.summary
        });
        return;
      }

      if (createData.mode === 'redirect' && createData.checkoutUrl) {
        window.location.assign(createData.checkoutUrl);
        return;
      }

      if (createData.mode === 'sandbox') {
        const confirmRes = await apiFetch('/api/payments/sandbox-confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentId: createData.paymentId })
        });
        const confirmData = await confirmRes.json();
        if (!confirmRes.ok) {
          setCheckoutError(formatApiError(confirmData, tx('فشل تأكيد الدفع', 'Payment confirmation failed'), lang));
          return;
        }

        setInvoiceDetails({
          invoiceNumber: confirmData.invoice.invoice_number,
          date: new Date(confirmData.invoice.paid_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US'),
          planName: currentPlanObj.name,
          subtotal: confirmData.invoice.amount_halalas / 100,
          vat: confirmData.invoice.vat_halalas / 100,
          total: confirmData.invoice.total_halalas / 100
        });
        setIsPaidSuccess(true);

        if (onUpdateUser && confirmData.user) {
          onUpdateUser({ ...user, ...confirmData.user, isAuthenticated: true });
        }
        fetchMyInvoices();
        if (isAdmin) fetchAdminOverview();
      }
    } catch {
      setCheckoutError(tx('حدث خطأ أثناء الاتصال ببوابة الدفع', 'Error connecting to payment gateway'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitTransferProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directTransferData) return;
    if (!senderReference.trim() && !senderNameOrPhone.trim()) {
      setCheckoutError(
        tx(
          'يرجى إدخال رقم مرجع التحويل أو اسم/رقم المحوِّل لتتمكن الإدارة من تأكيد استلام المبلغ.',
          'Please enter the transfer reference number or sender name/phone for verification.'
        )
      );
      return;
    }

    setIsProcessing(true);
    setCheckoutError(null);
    try {
      const res = await apiFetch('/api/payments/submit-transfer-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: directTransferData.paymentId,
          senderReference,
          senderNameOrPhone,
          notes: transferNotes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(formatApiError(data, tx('تعذر تسجيل بيانات التحويل', 'Failed to submit transfer proof'), lang));
        return;
      }
      setIsDirectSubmitted(true);
      fetchMyInvoices();
      if (isAdmin) fetchAdminOverview();
    } catch {
      setCheckoutError(tx('حدث خطأ أثناء الاتصال بالخادم', 'Server connection error'));
    } finally {
      setIsProcessing(false);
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
      fetchPaymentConfig();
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
      const res = await apiFetch('/api/admin/request-payout', {
        method: 'POST'
      });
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
      subscription: { label: tx('اشتراكات ميثاق الأسرية', 'Mithaq Family Subscriptions'), color: '#0F5C5A' },
      consultation: { label: tx('جلسات وعمولات الاستشارات (20%)', 'Consultations & Platform Fee (20%)'), color: '#C89B3C' },
      b2b: { label: tx('عقود برامج الشركات (B2B)', 'Corporate B2B Contracts'), color: '#10B981' }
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

  const directBank = gatewayConfig.directBankTransfer;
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
                ? tx('لوحة الإدارة المالية واستقبال المدفوعات - ميثاق', 'Mithaq Financial Admin & Payment Settings')
                : tx('باقات الاشتراك وبوابة الدفع - ميثاق', 'Mithaq Subscriptions & Checkout')}
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black leading-tight">
            {isAdmin
              ? tx('إدارة الإيرادات واستقبال التحويلات على حسابك البنكي الشخصي', 'Manage Revenue, Personal Bank & InstaPay Transfers')
              : tx('اختر الباقة المناسبة لسكينة واستقرار أسرتك', 'Choose the Right Plan for Your Family Serenity')}
          </h1>

          <p className="text-sm md:text-base text-slate-100/90 leading-relaxed font-medium">
            {isAdmin
              ? tx(
                  'يمكنك استقبال التحويلات مباشرة على حسابك البنكي الشخصي أو إنستاباي ومراجعتها بنقرة واحدة، مع إمكانية ربط Kashier للدفع الآلي بالبطاقات.',
                  'Receive payments directly into your personal Egyptian bank account or InstaPay with 1-click verification, or connect Kashier for automated card checkout.'
                )
              : tx(
                  'ترقية فورية لفتح محادثات مستشارك الذكي غير المحدودة، تحليل حوارات الأسرة، ونمط الشريكين عبر إنستاباي أو التحويل البنكي المباشر أو البطاقة.',
                  'Instant upgrade for unlimited Smart Advisor AI chats, family dialogue insights, and Couples Mode via InstaPay, direct bank transfer, or card.'
                )}
          </p>

          <div className="pt-1 flex flex-wrap gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                {tx('حالة الاستقبال:', 'Payment Mode:')}{' '}
                {directBank?.isConfigured && !gatewayConfig.hasLiveKeys
                  ? tx('التحويل المباشر للحساب الشخصي / إنستاباي مفعّل', 'Direct Personal Bank / InstaPay Active')
                  : gatewayConfig.hasLiveKeys
                    ? `${tx('بوابة حية', 'Live Gateway')} (${gatewayConfig.provider.toUpperCase()} - ${gatewayConfig.currency || 'EGP'})`
                    : tx('البطاقات في وضع الاختبار (Sandbox - EGP)', 'Cards in Sandbox Mode (EGP)')}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* ADMIN-ONLY SUB-TAB NAVIGATION */}
      {isAdmin && (
        <div className="flex items-center justify-center border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1">
            <button
              onClick={() => setActiveSubTab('analytics')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'analytics'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BarChart2 className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('تقارير الأرباح الحية (للمدير)', 'Live Revenue Analytics')}</span>
            </button>

            <button
              onClick={() => setActiveSubTab('pricing')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'pricing'
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Crown className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('خطط الاشتراكات وبوابة الدفع', 'Subscription Plans & Checkout')}</span>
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
              <span>{tx('الحساب البنكي الشخصي والتحويلات', 'Personal Bank, InstaPay & Transfers')}</span>
              {pendingTransfersQueue.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#C89B3C] text-slate-950 text-[10px] font-black">
                  {pendingTransfersQueue.length}
                </span>
              )}
            </button>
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
              <span className="text-[11px] font-bold text-emerald-600 block">
                {tx('محسوبة مباشرة من المعاملات الفعلية', 'Calculated directly from verified payments')}
              </span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('صافي دخل/عمولات المنصة', 'Net Platform Revenue')}</span>
                <Activity className="w-4 h-4 text-[#C89B3C]" />
              </div>
              <div className="text-2xl font-black text-[#0F5C5A] dark:text-[#C89B3C] font-mono">
                {(adminData?.kpis?.totalCommissionSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
              <span className="text-[11px] font-bold text-slate-500">{tx('الاشتراكات + عمولة 20%', 'Subscriptions + 20% fee')}</span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('الرصيد المتاح للتسوية', 'Available Settlement Balance')}</span>
                <DollarSign className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {(adminData?.kpis?.availablePayoutSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
              <span className="text-[11px] font-bold text-blue-600">
                {tx('تحويل بنكي مباشر / لوحة Kashier', 'Direct bank transfer / Kashier')}
              </span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500">{tx('المشتركون المدفوعون', 'Paid Subscribers')}</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 font-mono">
                {adminData?.kpis?.paidUsersTotal ?? 0} / {adminData?.kpis?.usersTotal ?? 0}
              </div>
              <span className="text-[11px] font-bold text-slate-500">{tx('مستخدمين في باقات Plus/VIP', 'Plus / VIP active members')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0F5C5A]" />
                <span>{tx('تطور الإيرادات الشهرية الفعلية', 'Monthly Revenue Trend')}</span>
              </h3>
              {monthlyChartData.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 text-xs font-bold text-slate-500 text-center p-6">
                  {tx(
                    'لا توجد معاملات مدفوعة مسجلة بعد. ستظهر الرسوم البيانية تلقائياً فور إتمام أول عملية دفع.',
                    'No paid transactions yet. Charts appear automatically after the first confirmed payment.'
                  )}
                </div>
              ) : (
                <div className="w-full h-[280px]" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip currencyLabel={currencyLabel} />} />
                      <Legend />
                      <Area type="monotone" dataKey="saas" name={tx('اشتراكات', 'Subscriptions')} stackId="1" stroke="#0F5C5A" fill="#0F5C5A" fillOpacity={0.6} />
                      <Area type="monotone" dataKey="consultations" name={tx('الاستشارات', 'Consultations')} stackId="1" stroke="#C89B3C" fill="#C89B3C" fillOpacity={0.6} />
                      <Area type="monotone" dataKey="b2b" name="B2B" stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('توزيع مصادر الإيرادات الفعلية', 'Revenue Streams Breakdown')}</span>
              </h3>
              {streamPieData.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 text-xs font-bold text-slate-500 text-center p-6">
                  {tx('بانتظار أول عملية دفع لتوزيع الإيرادات بين الاشتراكات والاستشارات.', 'Awaiting first confirmed payment to display revenue breakdown.')}
                </div>
              ) : (
                <>
                  <div className="w-full h-[210px]" dir="ltr">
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

          <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-blue-600" />
              <span>{tx('نشاط وسائل الدفع الفعلية', 'Payment Methods Activity')}</span>
            </h3>
            {methodChartData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 text-xs font-bold text-slate-500 text-center p-6">
                {tx('لا توجد عمليات دفع مسجلة لعرض توزيع الوسائل بعد.', 'No recorded payments yet.')}
              </div>
            ) : (
              <div className="w-full h-[260px]" dir="ltr">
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
            )}
          </div>
        </div>
      )}

      {/* VIEW 2 (ADMIN ONLY): PERSONAL BANK SETTINGS, INSTAPAY & TRANSFERS QUEUE */}
      {isAdmin && activeSubTab === 'payouts' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 font-bold leading-relaxed space-y-1">
            <p>
              {tx(
                'استقبال الأموال على حسابك البنكي الشخصي مباشرة (بدون سجل تجاري):',
                'Receive payments directly to your personal Egyptian bank account:'
              )}
            </p>
            <p className="font-normal">
              {tx(
                'أدخل بيانات حسابك الشخصي (الاسم، البنك، عنوان إنستاباي IPA أو رقم الهاتف، ورقم الآيبان/الحساب). ستظهر هذه البيانات للعملاء في صفحة الدفع للتحويل إليك فوراً وإرفاق رقم المرجع، وبعدها تضغط "تأكيد الاستلام" لتفعيل اشتراكهم وإصدار الفاتورة تلقائياً.',
                'Enter your personal bank name, account holder name, InstaPay handle/mobile, and IBAN or account number. Customers see these details at checkout, transfer directly to you, and submit their reference number for your 1-click confirmation.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500">{tx('صافي دخل المنصة المسجل', 'Net Recorded Income')}</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {(adminData?.kpis?.totalCommissionSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">{tx('الرصيد المتاح لتسجيل التسوية', 'Available Settlement Balance')}</span>
              <div className="text-2xl font-black text-[#0F5C5A] dark:text-[#C89B3C] font-mono">
                {(adminData?.kpis?.availablePayoutSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500">{tx('إجمالي التسويات المسجلة', 'Total Recorded Settlements')}</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {(adminData?.kpis?.totalPaidOutSar ?? 0).toLocaleString()} {currencyLabel}
              </div>
            </div>
          </div>

          {/* Pending Direct Transfers Queue */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-[#C89B3C]/40 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('طلبات التحويل البنكي / إنستاباي بانتظار المراجعة', 'Pending Bank & InstaPay Transfers')}</span>
              </h3>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                {pendingTransfersQueue.length}
              </span>
            </div>

            {pendingTransfersQueue.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 dark:bg-white/5">
                {tx('لا توجد تحويلات بانتظار المراجعة حالياً.', 'No pending bank or InstaPay transfers at the moment.')}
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
                          {tr.source_type === 'subscription'
                            ? tx(`ترقية باقة (${tr.reference_id.toUpperCase()})`, `Subscription (${tr.reference_id.toUpperCase()})`)
                            : tx('حجز جلسة استشارية', 'Consultation Booking')}
                          {' • '}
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
                          {tx('تأكيد الاستلام والتفعيل', 'Confirm & Activate')}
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
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">
                    {tx('اسم البنك (مثال: البنك الأهلي المصري / CIB / بنك مصر / الراجحي)', 'Bank Name (e.g., NBE / CIB / Banque Misr)')}
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder={tx('البنك الأهلي المصري', 'National Bank of Egypt')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">
                    {tx('الاسم الكامل لصاحب الحساب البنكي الشخصي', 'Personal Account Holder Full Name')}
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder={tx('الاسم كما هو مسجل في البنك...', 'Full legal name on bank account...')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">
                    {tx('عنوان إنستاباي (InstaPay IPA أو رقم الموبايل المربوط)', 'InstaPay Handle (IPA e.g. name@instapay or Mobile #)')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={instapayHandle}
                    onChange={(e) => setInstapayHandle(e.target.value)}
                    placeholder="name@instapay or +2010xxxxxxxx"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      {tx('رقم الآيبان الدولي (IBAN)', 'International IBAN')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={iban}
                      onChange={(e) => setIban(e.target.value)}
                      placeholder="EG... / SA... / AE..."
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      {tx('رمز السويفت الدولي (SWIFT / BIC)', 'SWIFT / BIC Code')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={swiftCode}
                      onChange={(e) => setSwiftCode(e.target.value)}
                      placeholder="NBEGEGCX"
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      {tx('رقم الحساب البنكي (اختياري)', 'Bank Account Number (Optional)')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="000000000000"
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono font-bold text-left"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {tx('إظهار الدفع بالتحويل الشخصي وإنستاباي للعملاء', 'Enable InstaPay & Personal Bank Transfer at Checkout')}
                  </span>
                  <input
                    type="checkbox"
                    checked={directTransferEnabled}
                    onChange={(e) => setDirectTransferEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5C5A]"
                  />
                </label>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-bold">{tx('دورية التسوية المفضلة:', 'Preferred Settlement Cycle:')}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPayoutSchedule('weekly')}
                      className={`px-3 py-1.5 rounded-xl font-bold ${payoutSchedule === 'weekly' ? 'bg-[#0F5C5A] text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                    >
                      {tx('أسبوعي', 'Weekly')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayoutSchedule('monthly')}
                      className={`px-3 py-1.5 rounded-xl font-bold ${payoutSchedule === 'monthly' ? 'bg-[#0F5C5A] text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                    >
                      {tx('شهري', 'Monthly')}
                    </button>
                  </div>
                </div>

                {bankError && (
                  <div className="p-2.5 rounded-xl bg-rose-100 text-rose-800 font-bold text-center">{bankError}</div>
                )}
                {isBankSaved && (
                  <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-center">
                    {tx('تم حفظ بيانات حسابك الشخصي بنجاح وتفعيل استقبال التحويلات!', 'Personal bank & InstaPay settings saved!')}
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
                    {tx('حفظ بيانات الحساب الشخصي', 'Save Personal Bank Details')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestPayout}
                    className="py-3 px-4 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{tx('تسجيل قيد تسوية', 'Record Settlement')} ({(adminData?.kpis?.availablePayoutSar ?? 0).toLocaleString()} {currencyLabel})</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <span>{tx('سجل التسويات المحاسبية (Settlement Ledger)', 'Settlement Ledger')}</span>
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
                        <th className="py-2">{tx('الحالة', 'Status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(adminData?.payouts || []).map((po: any) => (
                        <tr key={po.id}>
                          <td className="py-2.5 font-mono text-[11px]">{po.reference}</td>
                          <td className="py-2.5">{po.created_at}</td>
                          <td className="py-2.5 font-mono font-bold text-emerald-600">{Number(po.amount_sar).toLocaleString()} {currencyLabel}</td>
                          <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold">{po.status}</span></td>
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

      {/* VIEW 3 (PUBLIC USER & ADMIN): SUBSCRIPTION PRICING & PERSONAL INVOICES */}
      {activeSubTab === 'pricing' && (
        <div className="space-y-8 animate-in fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-[#0F5C5A] dark:text-[#C89B3C] flex items-center justify-center"><Crown className="w-5 h-5" /></div>
              <h3 className="font-extrabold text-base">{tx('1. اشتراكات أسرية مرنة', '1. Flexible Family Plans')}</h3>
              <p className="text-xs text-slate-500">
                {tx(
                  `تبدأ من ${formatPrice(199)} شهرياً للوصول غير المحدود لمستشارك الذكي وتحليل العلاقات.`,
                  `Starting at ${formatPrice(199)}/month for unlimited Smart Advisor counseling and relationship analytics.`
                )}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-[#C89B3C] flex items-center justify-center"><Video className="w-5 h-5" /></div>
              <h3 className="font-extrabold text-base">{tx('2. جلسات استشارية معتمدة', '2. Certified Live Sessions')}</h3>
              <p className="text-xs text-slate-500">
                {tx(
                  'خصم 10% لمشتركي Plus، وجلسات مشمولة مجاناً لمشتركي باقة VIP.',
                  '10% off for Plus members, and complimentary consultations included in VIP.'
                )}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center"><Building2 className="w-5 h-5" /></div>
              <h3 className="font-extrabold text-base">{tx('3. دفع آمن في الوطن العربي', '3. Pan-Arab Flexible Payments')}</h3>
              <p className="text-xs text-slate-500">
                {tx(
                  'إنستاباي في مصر، التحويل البنكي الدولي (IBAN / SWIFT) من الخليج والوطن العربي، أو البطاقات والمحافظ الإلكترونية.',
                  'InstaPay in Egypt, international IBAN/SWIFT transfers across the Arab world, plus cards and wallets.'
                )}
              </p>
            </div>
          </div>

          {/* Pending Direct Bank Transfers Banner for User */}
          {user.isAuthenticated && myPendingTransfers.length > 0 && (
            <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
              <h3 className="font-extrabold text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{tx('حالة طلبات التحويل البنكي / إنستاباي الخاصة بك', 'Your Direct Bank / InstaPay Transfer Requests')}</span>
              </h3>
              <div className="space-y-2">
                {myPendingTransfers.map((tr) => (
                  <div key={tr.id} className="p-3 rounded-2xl bg-white dark:bg-[#0B1A19] border border-amber-200/70 dark:border-amber-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold">
                        {tr.source_type === 'subscription'
                          ? tx(`اشتراك (${tr.reference_id.toUpperCase()})`, `Plan (${tr.reference_id.toUpperCase()})`)
                          : tx('حجز جلسة استشارية', 'Consultation')}
                      </span>
                      <span className="text-slate-400 mx-2">•</span>
                      <span className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                        {(tr.total_halalas / 100).toFixed(2)} {currencyLabel}
                      </span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      tr.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}>
                      {tr.status === 'rejected'
                        ? tx('مرفوض - يرجى التواصل أو المحاولة مجدداً', 'Rejected - please retry')
                        : tx('قيد المراجعة وتأكيد الاستلام', 'Awaiting Admin Verification')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6 pt-2">
            <div className="flex flex-col items-center justify-center gap-3">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white text-center">
                {tx('اختر الباقة المناسبة لاحتياجات أسرتك', 'Choose Your Family Subscription Plan')}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="inline-flex items-center p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition ${
                      billingCycle === 'monthly' ? 'bg-[#0F5C5A] text-white shadow-md' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tx('دفع شهري', 'Monthly')}
                  </button>
                  <button
                    onClick={() => setBillingCycle('yearly')}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      billingCycle === 'yearly' ? 'bg-[#0F5C5A] text-white shadow-md' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span>{tx('دفع سنوي', 'Yearly')}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#C89B3C] text-slate-950 font-extrabold text-[10px]">
                      {tx('خصم 25%', 'Save 25%')}
                    </span>
                  </button>
                </div>

                <select
                  aria-label={tx('عملة العرض', 'Display Currency')}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-black text-[#0F5C5A] dark:text-[#C89B3C] cursor-pointer"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {isAr ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
              {plans.map((plan) => {
                const isCurrent = user.subscription === plan.id;
                const price = billingCycle === 'monthly' ? plan.priceMonthly : plan.priceYearly;

                return (
                  <div key={plan.id} className={`relative rounded-3xl p-6 border transition flex flex-col justify-between shadow-sm hover:shadow-xl ${plan.color}`}>
                    {plan.popular && (
                      <div className={`absolute -top-3.5 ${isAr ? 'right-6' : 'left-6'} px-3.5 py-1 rounded-full bg-[#0F5C5A] text-white font-extrabold text-[11px] shadow-md flex items-center gap-1`}>
                        <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" />
                        <span>{plan.badge}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3 className="text-xl font-black text-slate-900 dark:text-white">{plan.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">{plan.description}</p>
                      </div>

                      <div className="pt-2">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-black text-slate-900 dark:text-white">
                            {price === 0 ? tx('مجاناً', 'Free') : formatPrice(price)}
                          </span>
                          {price > 0 && (
                            <span className="text-xs text-slate-500 font-bold">
                              / {billingCycle === 'monthly' ? tx('شهرياً', 'mo') : tx('سنوياً', 'yr')}
                            </span>
                          )}
                        </div>
                        {billingCycle === 'yearly' && price > 0 && (
                          <p className="text-[11px] text-emerald-600 font-bold mt-1">
                            {tx(
                              `توفير ${formatPrice(plan.priceMonthly * 12 - plan.priceYearly)} سنوياً`,
                              `Save ${formatPrice(plan.priceMonthly * 12 - plan.priceYearly)}/year`
                            )}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          {tx('المزايا المشمولة:', 'Included Features:')}
                        </span>
                        {plan.features.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="w-4 h-4 text-[#0F5C5A] dark:text-[#C89B3C] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800/80">
                      {isCurrent ? (
                        <div className="w-full py-3 rounded-2xl bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 font-extrabold text-xs flex items-center justify-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <span>{tx('باقتك الحالية المفعّلة', 'Current Active Plan')}</span>
                        </div>
                      ) : plan.id === 'free' ? (
                        <button disabled className="w-full py-3 rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 font-bold text-xs cursor-not-allowed">
                          {tx('الباقة الافتراضية المجانية', 'Default Free Plan')}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSubscribeClick(plan.id)}
                          className={`w-full py-3.5 rounded-2xl font-black text-xs transition shadow-md flex items-center justify-center gap-2 ${
                            plan.id === 'vip' ? 'bg-[#C89B3C] hover:bg-[#b58a32] text-slate-950' : 'bg-[#0F5C5A] hover:bg-[#157A77] text-white'
                          }`}
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>
                            {user.isAuthenticated
                              ? tx(`الترقية إلى ${plan.name}`, `Upgrade to ${plan.name}`)
                              : tx('تسجيل الدخول والترقية', 'Sign In to Upgrade')}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* USER PERSONAL INVOICES SECTION */}
          {user.isAuthenticated && myInvoices.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1A19] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#C89B3C]" />
                <span>{tx('سجل فواتيرك ومدفوعاتك الشخصية', 'Your Personal Invoices & Payments')}</span>
              </h3>
              <div className="overflow-x-auto">
                <table className={`w-full ${isAr ? 'text-right' : 'text-left'} text-xs`}>
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                      <th className="py-2">{tx('رقم الفاتورة', 'Invoice #')}</th>
                      <th className="py-2">{tx('الخدمة', 'Service')}</th>
                      <th className="py-2">{tx('الوسيلة', 'Method')}</th>
                      <th className="py-2">{tx('الإجمالي (شامل 14% VAT)', 'Total (incl. 14% VAT)')}</th>
                      <th className="py-2">{tx('التاريخ', 'Date')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">{inv.invoice_number}</td>
                        <td className="py-2.5 font-bold">
                          {inv.source_type === 'subscription'
                            ? tx(`اشتراك باقة ${inv.reference_id.toUpperCase()}`, `${inv.reference_id.toUpperCase()} Plan`)
                            : tx('حجز جلسة استشارية', 'Consultation Booking')}
                        </td>
                        <td className="py-2.5 uppercase font-mono">{inv.method}</td>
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

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-[#0F5C5A]">
                  <CreditCard className="w-5 h-5 text-[#0F5C5A] dark:text-[#C89B3C]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {directTransferData ? tx('إتمام التحويل البنكي / إنستاباي', 'Complete Bank / InstaPay Transfer') : tx('بوابة الدفع الفوري', 'Checkout')}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {tx('ترقية حسابك إلى', 'Upgrade to')} {currentPlanObj.name}
                  </p>
                </div>
              </div>
              <button onClick={resetCheckoutState} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
                ✕
              </button>
            </div>

            {isPaidSuccess && invoiceDetails ? (
              <div className="space-y-5 text-center py-2">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    {tx('تم الدفع وتفعيل الباقة بنجاح!', 'Payment Confirmed & Plan Activated!')}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {tx('تم تسجيل العملية في قاعدة البيانات وإصدار الفاتورة.', 'Transaction recorded and invoice issued.')}
                  </p>
                </div>

                <div className={`p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${isAr ? 'text-right' : 'text-left'} text-xs space-y-2`}>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-500">
                    <span>{tx('رقم الفاتورة:', 'Invoice #:')} {invoiceDetails.invoiceNumber}</span>
                    <span>{invoiceDetails.date}</span>
                  </div>
                  <div className="flex justify-between"><span className="text-slate-500">{tx('الباقة:', 'Plan:')}</span><span className="font-bold">{invoiceDetails.planName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">{tx('المبلغ قبل الضريبة:', 'Subtotal:')}</span><span className="font-bold">{invoiceDetails.subtotal} {currencyLabel}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">{tx('ضريبة القيمة المضافة (14%):', 'VAT (14%):')}</span><span className="font-bold">{invoiceDetails.vat} {currencyLabel}</span></div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-sm font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                    <span>{tx('الإجمالي المدفوع:', 'Total Paid:')}</span>
                    <span>{invoiceDetails.total} {currencyLabel}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => window.print()} className="flex-1 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 font-bold text-xs flex items-center justify-center gap-1.5">
                    <Printer className="w-4 h-4" />
                    <span>{tx('طباعة الفاتورة', 'Print Invoice')}</span>
                  </button>
                  <button onClick={resetCheckoutState} className="flex-1 py-3 rounded-2xl bg-[#0F5C5A] text-white font-bold text-xs">
                    {tx('العودة للمنصة', 'Back to Platform')}
                  </button>
                </div>
              </div>
            ) : isDirectSubmitted ? (
              <div className="space-y-4 text-center py-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                  {tx('تم استلام بيانات التحويل للمراجعة!', 'Transfer Proof Submitted!')}
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {tx(
                    'سيتم مطابقة المبلغ على الحساب البنكي / إنستاباي وتفعيل باقتك وإصدار الفاتورة فوراً.',
                    'We will verify the incoming transfer on the bank / InstaPay account and activate your plan right away.'
                  )}
                </p>
                <button
                  onClick={resetCheckoutState}
                  className="w-full py-3 rounded-2xl bg-[#0F5C5A] text-white font-bold text-xs"
                >
                  {tx('العودة للمنصة', 'Done')}
                </button>
              </div>
            ) : directTransferData ? (
              <form onSubmit={handleSubmitTransferProof} className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
                    {tx('المبلغ المطلوب تحويله:', 'Exact Amount to Transfer:')}
                  </span>
                  <div className="text-2xl font-black font-mono text-[#0F5C5A] dark:text-[#C89B3C]">
                    {currency !== 'EGP'
                      ? `${formatPrice(directTransferData.summary.totalEgp)} (${directTransferData.summary.totalEgp.toFixed(2)} ${currencyLabel})`
                      : `${directTransferData.summary.totalEgp.toFixed(2)} ${currencyLabel}`}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-[#C89B3C]" />
                    <span>{tx('بيانات الحساب المستلم (إنستاباي / تحويل بنكي دولي):', 'Recipient Bank / InstaPay / International Wire:')}</span>
                  </p>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">{tx('البنك:', 'Bank:')}</span>
                    <span className="font-bold">{directTransferData.bankDetails.bankName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">{tx('اسم المستفيد:', 'Beneficiary:')}</span>
                    <span className="font-bold">{directTransferData.bankDetails.accountHolder}</span>
                  </div>
                  {directTransferData.bankDetails.instapayHandle && (
                    <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">InstaPay:</span>
                      <div className="flex items-center gap-1.5">
                        <code dir="ltr" className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                          {directTransferData.bankDetails.instapayHandle}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyValue('ipa', directTransferData.bankDetails.instapayHandle)}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                          {copiedField === 'ipa' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  {directTransferData.bankDetails.iban && (
                    <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">IBAN:</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <code dir="ltr" className="font-mono font-bold text-[11px] truncate text-[#0F5C5A] dark:text-[#C89B3C]">
                          {directTransferData.bankDetails.iban}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyValue('iban', directTransferData.bankDetails.iban)}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                        >
                          {copiedField === 'iban' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  {directTransferData.bankDetails.swiftCode && (
                    <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">SWIFT / BIC:</span>
                      <div className="flex items-center gap-1.5">
                        <code dir="ltr" className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                          {directTransferData.bankDetails.swiftCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyValue('swift', directTransferData.bankDetails.swiftCode!)}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                          {copiedField === 'swift' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  {directTransferData.bankDetails.accountNumber && (
                    <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">{tx('رقم الحساب:', 'Account #:')}</span>
                      <div className="flex items-center gap-1.5">
                        <code dir="ltr" className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">
                          {directTransferData.bankDetails.accountNumber}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyValue('acc', directTransferData.bankDetails.accountNumber)}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                          {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="font-bold block mb-1">
                      {tx('رقم مرجع التحويل / العملية (Reference Number)', 'Transfer Reference / Transaction ID')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={senderReference}
                      onChange={(e) => setSenderReference(e.target.value)}
                      placeholder="e.g. IPN-123456789"
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono text-left"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">
                      {tx('اسم المحوِّل أو رقم الموبايل / عنوان إنستاباي الخاص بك', 'Sender Name / Phone / InstaPay Address')}
                    </label>
                    <input
                      type="text"
                      value={senderNameOrPhone}
                      onChange={(e) => setSenderNameOrPhone(e.target.value)}
                      placeholder={tx('الاسم أو 010xxxxxxxx', 'Name or phone number')}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">{tx('ملاحظات إضافية (اختياري)', 'Notes (Optional)')}</label>
                    <input
                      type="text"
                      value={transferNotes}
                      onChange={(e) => setTransferNotes(e.target.value)}
                      placeholder={tx('أي تفاصيل تساعد في تسريع المطابقة...', 'Optional transfer note...')}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                {checkoutError && (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-bold">
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-xs transition shadow-lg disabled:opacity-50"
                >
                  {isProcessing
                    ? tx('جاري الإرسال...', 'Submitting...')
                    : tx('تم التحويل — إرسال بيانات التأكيد', 'I Have Transferred — Submit Confirmation')}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs"><span className="font-bold">{tx('الباقة المختارة:', 'Selected Plan:')}</span><span className="font-extrabold text-[#0F5C5A] dark:text-[#C89B3C]">{currentPlanObj.name}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-slate-500">{tx('سعر الاشتراك:', 'Subtotal:')}</span><span className="font-bold">{formatPrice(rawPrice)}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-slate-500">{tx('ضريبة القيمة المضافة VAT (14%):', 'VAT (14%):')}</span><span className="font-bold">{formatPrice(vatAmount, { exactEgpDecimals: true })}</span></div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-sm">
                    <span className="font-black">{tx('المبلغ الإجمالي المستحق:', 'Total Due:')}</span>
                    <span className="text-base font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                      {currency !== 'EGP'
                        ? `${formatPrice(totalPrice)} (${totalPrice} ${currencyLabel})`
                        : `${totalPrice} ${currencyLabel}`}
                    </span>
                  </div>
                  {gatewayConfig.provider === 'kashier' && gatewayConfig.currency && gatewayConfig.currency !== 'EGP' && (
                    <div className="text-[11px] font-bold text-slate-500 pt-1">
                      Kashier: {(totalPrice * (gatewayConfig.exchangeRate || 1)).toFixed(2)} {gatewayConfig.currency}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold block">{tx('طريقة الدفع:', 'Payment Method:')}</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {directBank?.isConfigured && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('instapay')}
                          className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${
                            paymentMethod === 'instapay'
                              ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <Zap className="w-5 h-5 text-[#C89B3C]" />
                          <span>{tx('إنستاباي (InstaPay)', 'InstaPay Direct')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('bank_transfer')}
                          className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${
                            paymentMethod === 'bank_transfer'
                              ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <Landmark className="w-5 h-5 text-[#0F5C5A] dark:text-[#C89B3C]" />
                          <span>{tx('تحويل بنكي مباشر', 'Direct Bank Transfer')}</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === 'card'
                          ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <CreditCard className="w-5 h-5 text-blue-600" />
                      <span>{tx('بطاقة بنكية', 'Bank Card')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('wallet')}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === 'wallet'
                          ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <Zap className="w-5 h-5 text-emerald-600" />
                      <span>{tx('محفظة إلكترونية', 'E-Wallet')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('applepay')}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === 'applepay'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <Zap className="w-5 h-5 text-amber-400" />
                      <span>Apple Pay</span>
                    </button>
                  </div>
                  {!directBank?.isConfigured && isAdmin && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bold pt-1">
                      {tx(
                        'ملاحظة للإدارة: لتفعيل استقبال التحويلات على حسابك البنكي الشخصي أو إنستاباي، أضف بياناتك من تبويب "الحساب البنكي الشخصي".',
                        'Admin tip: Add your personal bank / InstaPay details in the Personal Bank tab to enable direct transfers.'
                      )}
                    </p>
                  )}
                </div>

                {checkoutError && (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-bold">
                    {checkoutError}
                  </div>
                )}

                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2 font-medium">
                  <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {paymentMethod === 'instapay' || paymentMethod === 'bank_transfer'
                      ? tx(
                          'تحويل مباشر إلى الحساب البنكي الشخصي لصاحب المنصة عبر إنستاباي أو التحويل البنكي مع تأكيد فوري بعد المراجعة.',
                          'Direct transfer to the platform owner’s personal bank account via InstaPay or bank transfer.'
                        )
                      : gatewayConfig.hasLiveKeys
                        ? tx(
                            `سيتم توجيهك لصفحة الدفع الآمنة (${gatewayConfig.provider.toUpperCase()}) لإتمام السداد بـ 3D Secure.`,
                            `Redirecting to secure checkout (${gatewayConfig.provider.toUpperCase()}) with 3D Secure.`
                          )
                        : tx(
                            'الدفع الإلكتروني بالبطاقات في وضع الاختبار (Sandbox): لإتمام الدفع الفعلي اختر إنستاباي/تحويل بنكي أو اربط بوابة Kashier.',
                            'Cards are in Sandbox test mode; choose InstaPay / Bank Transfer for live transfer or connect Kashier merchant keys.'
                          )}
                  </span>
                </div>

                <button
                  onClick={handleProcessPayment}
                  disabled={isProcessing}
                  className="w-full py-4 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-xs transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Receipt className="w-4 h-4" />
                  <span>
                    {isProcessing
                      ? tx('جاري المتابعة...', 'Processing...')
                      : paymentMethod === 'instapay' || paymentMethod === 'bank_transfer'
                        ? tx(`عرض بيانات التحويل (${formatPrice(totalPrice)})`, `Show Transfer Details (${formatPrice(totalPrice)})`)
                        : tx(`دفع ${formatPrice(totalPrice)} وتفعيل الاشتراك`, `Pay ${formatPrice(totalPrice)} & Activate`)}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
