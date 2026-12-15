import React, { useState } from 'react';
import {
  Phone,
  MessageSquare,
  Zap,
  Star,
  Calendar,
  ShieldCheck,
  X,
  CheckCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Search,
  Headphones,
  Mail,
  Landmark,
  Copy,
  Check
} from 'lucide-react';
import { Consultant, Appointment, User as UserType } from '../types';
import { MOCK_CONSULTANTS, MOCK_APPOINTMENTS } from '../data/platformCatalog';
import { sendEmailNotification } from '../services/notificationService';
import { getSessionEffectivePrice } from '../utils/entitlements';
import { useLanguage } from '../contexts/LanguageContext';
import { formatApiError, apiFetch } from '../utils/authToken';

interface CounselingModuleProps {
  user: UserType;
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

export const CounselingModule: React.FC<CounselingModuleProps> = ({ user, onRequireAuth }) => {
  const { lang, isAr, tx, currency, formatPrice } = useLanguage();
  const currencyLabel = tx('ج.م', 'EGP');

  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingConsultant, setBookingConsultant] = useState<Consultant | null>(null);

  // Booking Form State
  const [selectedFormat, setSelectedFormat] = useState<'voice' | 'text' | 'emergency'>('voice');
  const [selectedDate] = useState('2026-07-29');
  const [selectedTime, setSelectedTime] = useState('07:00 م');
  const [bookingNotes, setBookingNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'mada' | 'applepay' | 'card' | 'wallet' | 'instapay' | 'bank_transfer'>('card');
  const [gatewayProvider, setGatewayProvider] = useState<string>('sandbox');
  const [directBank, setDirectBank] = useState<DirectBankConfig | null>(null);
  const [isProcessingBooking, setIsProcessingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);

  // Direct Transfer Step 2
  const [directTransferData, setDirectTransferData] = useState<{
    paymentId: string;
    bankDetails: DirectBankConfig;
    summary: { description: string; subtotalEgp: number; vatEgp: number; totalEgp: number };
  } | null>(null);
  const [senderReference, setSenderReference] = useState('');
  const [senderNameOrPhone, setSenderNameOrPhone] = useState('');
  const [isDirectSubmitted, setIsDirectSubmitted] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Live Session Room Simulator State
  const [activeLiveSession, setActiveLiveSession] = useState<Appointment | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [liveChatInput, setLiveChatInput] = useState('');
  const [liveChatMessages, setLiveChatMessages] = useState<{ sender: string; text: string; time: string }[]>([
    {
      sender: tx('مستشارك الذكي العاطفي', 'Smart Emotional Advisor'),
      text: tx(
        'أهلاً بك في الجلسة الاستشارية الخاصة بميثاق. أود أن أسمع منك أولاً كيف تشعر اليوم؟',
        'Welcome to your private Mithaq consultation session. How are you feeling today?'
      ),
      time: '07:00 PM'
    }
  ]);

  const [appointmentsList, setAppointmentsList] = useState<Appointment[]>(
    user.isAuthenticated ? [] : MOCK_APPOINTMENTS
  );

  React.useEffect(() => {
    fetch('/api/payments/config')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.provider) setGatewayProvider(d.provider);
        if (d?.directBankTransfer) {
          setDirectBank(d.directBankTransfer);
          if (d.directBankTransfer.isConfigured && !d.hasLiveKeys) {
            setPaymentMethod('instapay');
          }
        }
      })
      .catch(() => {});

    if (!user.isAuthenticated) {
      setAppointmentsList(MOCK_APPOINTMENTS);
      return;
    }
    apiFetch('/api/payments/my-data')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.appointments) {
          setAppointmentsList(d.appointments);
        }
      })
      .catch(() => {});
  }, [user.id, user.isAuthenticated]);

  const filteredConsultants = MOCK_CONSULTANTS.filter(c => {
    const matchesSpecialty = selectedSpecialty === 'all' || c.specialty === selectedSpecialty;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.specialtyAr.toLowerCase().includes(q) ||
      c.bio.toLowerCase().includes(q);
    return matchesSpecialty && matchesSearch;
  });

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(prev => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore
    }
  };

  const closeBookingModal = () => {
    setBookingConsultant(null);
    setBookingError(null);
    setIsBookingSuccess(false);
    setDirectTransferData(null);
    setIsDirectSubmitted(false);
    setSenderReference('');
    setSenderNameOrPhone('');
  };

  const handleConfirmBooking = async () => {
    if (!bookingConsultant) return;
    if (!user.isAuthenticated) {
      setBookingConsultant(null);
      onRequireAuth?.();
      return;
    }

    setIsProcessingBooking(true);
    setBookingError(null);

    try {
      const createRes = await apiFetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'consultation',
          referenceId: bookingConsultant.id,
          method: paymentMethod,
          bookingMeta: {
            date: selectedDate,
            timeSlot: selectedTime,
            format: selectedFormat,
            notes: bookingNotes || tx('حجز استشارة جديدة عبر منصة ميثاق', 'New consultation booking via Mithaq')
          }
        })
      });

      const createData = await createRes.json();
      if (!createRes.ok) {
        setBookingError(formatApiError(createData, tx('تعذر إتمام حجز الجلسة', 'Failed to book session'), lang));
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
        if (!confirmRes.ok) {
          setBookingError(tx('فشل تأكيد الدفع للجلسة', 'Payment confirmation failed'));
          return;
        }
      }

      const { finalPrice } = getSessionEffectivePrice(bookingConsultant.sessionPrice, user, lang);
      const newApp: Appointment = {
        id: `app-${Date.now()}`,
        userId: user.id,
        userName: user.name,
        userAvatar: user.avatar,
        consultantId: bookingConsultant.id,
        consultantName: bookingConsultant.name,
        consultantAvatar: bookingConsultant.avatar,
        consultantTitle: bookingConsultant.title,
        specialtyAr: bookingConsultant.specialtyAr,
        date: selectedDate,
        timeSlot: selectedTime,
        format: selectedFormat,
        status: 'scheduled',
        price: finalPrice,
        notes: bookingNotes || tx('حجز استشارة جديدة عبر منصة ميثاق', 'New consultation booking via Mithaq'),
        meetingLink: `https://mithaq.app/meet/live-session-${Date.now()}`
      };

      setAppointmentsList([newApp, ...appointmentsList]);
      setIsBookingSuccess(true);

      sendEmailNotification({
        type: 'new_booking',
        consultantName: bookingConsultant.name,
        recipientEmail: 'mhenedy87@gmail.com',
        clientName: user.name,
        sessionDetails: {
          date: selectedDate,
          time: selectedTime,
          format: selectedFormat === 'voice' ? 'مكالمة صوتية' : selectedFormat === 'text' ? 'محادثة كتابية' : 'استشارة طارئة',
          notes: bookingNotes || 'حجز استشارة ميثاق الأسرية'
        }
      });

      setTimeout(() => {
        closeBookingModal();
      }, 2800);
    } catch {
      setBookingError(tx('حدث خطأ أثناء الاتصال ببوابة الدفع', 'Payment gateway connection error'));
    } finally {
      setIsProcessingBooking(false);
    }
  };

  const handleSubmitTransferProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directTransferData) return;
    if (!senderReference.trim() && !senderNameOrPhone.trim()) {
      setBookingError(tx('يرجى إدخال مرجع التحويل أو اسم/رقم المحوِّل', 'Please enter transfer reference or sender name/phone'));
      return;
    }
    setIsProcessingBooking(true);
    setBookingError(null);
    try {
      const res = await apiFetch('/api/payments/submit-transfer-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: directTransferData.paymentId,
          senderReference,
          senderNameOrPhone
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(formatApiError(data, tx('تعذر تسجيل بيانات التحويل', 'Could not submit transfer proof'), lang));
        return;
      }
      setIsDirectSubmitted(true);
    } catch {
      setBookingError(tx('حدث خطأ أثناء الاتصال بالخادم', 'Server connection error'));
    } finally {
      setIsProcessingBooking(false);
    }
  };

  const handleSendLiveMessage = () => {
    if (!liveChatInput.trim()) return;
    const msgContent = liveChatInput;
    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    const newMsg = {
      sender: user.name,
      text: msgContent,
      time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    };
    setLiveChatMessages([...liveChatMessages, newMsg]);
    setLiveChatInput('');

    sendEmailNotification({
      type: 'new_message',
      consultantName: activeLiveSession?.consultantName || 'المستشار',
      recipientEmail: 'mhenedy87@gmail.com',
      clientName: user.name,
      messageText: msgContent
    });

    setTimeout(() => {
      setLiveChatMessages(prev => [
        ...prev,
        {
          sender: activeLiveSession?.consultantName || tx('الاستشاري', 'Consultant'),
          text: tx(
            'فهمت وجهة نظرك تماماً. لنتحدث عن خطوة عملية نطبقها بدءاً من الغد.',
            'I understand your perspective completely. Let us agree on one practical step to start tomorrow.'
          ),
          time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      {/* Banner / Header */}
      <div className="bg-gradient-to-r from-[#0F5C5A] to-[#157A77] rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="max-w-2xl relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-[#C89B3C] text-slate-900 px-3 py-1 rounded-full font-extrabold text-xs">
            <ShieldCheck className="w-4 h-4" />
            <span>{tx('سرية تامة ومستشارون معتمدون', 'Complete Privacy & Certified Specialists')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {tx('الاستشارات الأسرية والزوجية ونخبة الخبراء', 'Marital & Family Consultations')}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
            {tx(
              'احجز جلساتك الفردية والزوجية عبر المكالمات الصوتية والمحادثات النصية السرية والاستشارات الطارئة مع نخبة استشاريي الوطن العربي لبناء بيت أكثر استقراراً وسكينة.',
              'Book private individual or couples voice, text, and urgent consultations with certified specialists to build a calmer, more resilient home.'
            )}
          </p>
        </div>
      </div>

      {/* Scheduled Upcoming Appointments Bar */}
      {appointmentsList.length > 0 && (
        <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-[#0F5C5A] dark:text-[#C89B3C] flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{tx(`مواعيدك الاستشارية القادمة (${appointmentsList.length})`, `Upcoming Consultations (${appointmentsList.length})`)}</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appointmentsList.map((app) => (
              <div key={app.id} className="p-4 rounded-2xl bg-[#0F5C5A]/5 dark:bg-white/5 border border-[#0F5C5A]/15 flex flex-col justify-between space-y-3">
                <div className="flex items-start gap-3">
                  <img src={app.consultantAvatar} alt={app.consultantName} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#C89B3C]" />
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{app.consultantName}</h4>
                    <p className="text-xs text-[#0F5C5A] dark:text-[#C89B3C] font-semibold">{app.consultantTitle}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{app.date} • {app.timeSlot}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    {app.format === 'voice'
                      ? tx('مكالمة صوتية مباشرة', 'Live Voice Call')
                      : app.format === 'text'
                        ? tx('محادثة كتابية', 'Text Chat')
                        : tx('استشارة طارئة', 'Urgent Session')}
                  </span>

                  <button
                    onClick={() => setActiveLiveSession(app)}
                    className="px-4 py-1.5 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold hover:bg-[#157A77] transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C89B3C]" />
                    <span>{tx('دخول القاعة الصوتية', 'Enter Audio Room')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Specialty Filter & Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className={`w-4 h-4 absolute ${isAr ? 'right-3.5' : 'left-3.5'} top-3.5 text-slate-400`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tx('ابحث باسم الاستشاري أو التخصص...', 'Search consultant name or specialty...')}
              className={`w-full bg-white dark:bg-[#122625] text-slate-900 dark:text-white ${isAr ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-medium focus:outline-none focus:border-[#0F5C5A]`}
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1">
            {[
              { id: 'all', label: tx('جميع الخبراء', 'All Experts') },
              { id: 'marriage', label: tx('استشارات زوجية', 'Marriage') },
              { id: 'parenting', label: tx('تربية الأبناء', 'Parenting') },
              { id: 'teenagers', label: tx('المراهقون', 'Teens') },
              { id: 'psychology', label: tx('الصحة النفسية', 'Mental Health') }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedSpecialty(tab.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition whitespace-nowrap ${
                  selectedSpecialty === tab.id
                    ? 'bg-[#0F5C5A] text-white shadow-sm'
                    : 'bg-white dark:bg-[#122625] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#0F5C5A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Consultant Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {filteredConsultants.map((c) => (
            <div
              key={c.id}
              className="bg-white dark:bg-[#122625] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <img src={c.avatar} alt={c.name} className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#C89B3C]/50" />
                    {c.isVerified && (
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0F5C5A] text-white flex items-center justify-center text-[10px]" title={tx('مستشار موثق', 'Verified Specialist')}>
                        ✓
                      </span>
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{c.name}</h3>
                      <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-xl text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{c.rating}</span>
                        <span className="text-slate-400 font-normal">({c.reviewsCount})</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#0F5C5A] dark:text-[#C89B3C] font-semibold mt-0.5">{c.title}</p>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      {tx(`خبرة ${c.yearsExperience} عاماً • ${c.totalConsultations}+ استشارة ناجحة`, `${c.yearsExperience} yrs experience • ${c.totalConsultations}+ sessions`)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 bg-slate-50 dark:bg-white/5 p-3 rounded-2xl">
                  {c.bio}
                </p>

                {/* Available Formats */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] font-bold text-slate-400">{tx('وسائل الاستشارة:', 'Formats:')}</span>
                  <div className="flex gap-1.5">
                    {c.availableFormats.includes('voice') && <span className="p-1.5 bg-blue-100 text-blue-800 rounded-lg text-[10px] font-bold flex items-center gap-1"><Phone className="w-3 h-3" /> {tx('صوتية', 'Voice')}</span>}
                    {c.availableFormats.includes('text') && <span className="p-1.5 bg-amber-100 text-amber-800 rounded-lg text-[10px] font-bold flex items-center gap-1"><MessageSquare className="w-3 h-3" /> {tx('كتابية', 'Text')}</span>}
                    {c.availableFormats.includes('emergency') && <span className="p-1.5 bg-rose-100 text-rose-800 rounded-lg text-[10px] font-bold flex items-center gap-1"><Zap className="w-3 h-3" /> {tx('طارئة', 'Urgent')}</span>}
                  </div>
                </div>
              </div>

              {/* Card Footer Price & Action */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">{tx('تكلفة الجلسة:', 'Session Fee:')}</span>
                  {(() => {
                    const { finalPrice, discountReason } = getSessionEffectivePrice(c.sessionPrice, user, lang);
                    return (
                      <div className="flex items-center gap-2 mt-0.5">
                        {finalPrice === 0 ? (
                          <span className="text-xs font-black bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-[#C89B3C] px-3 py-1 rounded-full border border-amber-200 dark:border-amber-800">
                            {tx('مشمولة مجاناً (VIP)', 'Included Free (VIP)')}
                          </span>
                        ) : (
                          <>
                            <span className="text-base font-black text-[#0F5C5A] dark:text-[#C89B3C] font-mono">
                              {formatPrice(finalPrice)}
                            </span>
                            {discountReason && (
                              <span className="text-[10px] line-through text-slate-400 font-mono">{formatPrice(c.sessionPrice)}</span>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <button
                  onClick={() => { setBookingError(null); setDirectTransferData(null); setIsDirectSubmitted(false); setBookingConsultant(c); }}
                  className="px-5 py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-xs hover:bg-[#157A77] transition shadow-md flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4 text-[#C89B3C]" />
                  <span>{tx('حجز موعد الاستشارة', 'Book Consultation')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Appointment Booking Modal */}
      {bookingConsultant && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">

            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <img src={bookingConsultant.avatar} alt="" className="w-10 h-10 rounded-xl object-cover ring-2 ring-[#C89B3C]" />
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {tx('حجز استشارة مع', 'Book Consultation with')} {bookingConsultant.name}
                  </h3>
                  <p className="text-xs text-[#0F5C5A] dark:text-[#C89B3C] font-semibold">{bookingConsultant.specialtyAr}</p>
                </div>
              </div>

              <button onClick={closeBookingModal} className="p-2 rounded-xl text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {isBookingSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl animate-bounce">
                  ✓
                </div>
                <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">
                  {tx('تم حجز الموعد بنجاح!', 'Appointment Confirmed!')}
                </h4>
                <p className="text-xs text-slate-500">
                  {tx('تم تسجيل الاستشارة وإرسال تفاصيل الموعد ورابط القاعة المباشرة إلى حسابك.', 'Details and live audio room access have been saved to your account.')}
                </p>
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl text-blue-900 dark:text-blue-200 text-xs font-bold flex items-center justify-center gap-2 max-w-sm mx-auto">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>{tx('تم إرسال إشعار بريدي تلقائي فوراً للمستشار', 'Email notification sent to specialist')}</span>
                </div>
              </div>
            ) : isDirectSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">
                  {tx('تم إرسال بيانات التحويل!', 'Transfer Proof Submitted!')}
                </h4>
                <p className="text-xs text-slate-500">
                  {tx(
                    'سيتم تأكيد استلام التحويل من الإدارة وتفعيل موعد الاستشارة فوراً.',
                    'Once the admin confirms receipt on the bank/InstaPay account, your appointment will be confirmed immediately.'
                  )}
                </p>
                <button
                  onClick={closeBookingModal}
                  className="w-full py-3 rounded-2xl bg-[#0F5C5A] text-white font-bold text-xs"
                >
                  {tx('حسناً', 'Done')}
                </button>
              </div>
            ) : directTransferData ? (
              <form onSubmit={handleSubmitTransferProof} className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
                    {tx('المبلغ المطلوب تحويله:', 'Amount to Transfer:')}
                  </span>
                  <div className="text-2xl font-black font-mono text-[#0F5C5A] dark:text-[#C89B3C]">
                    {currency !== 'EGP'
                      ? `${formatPrice(directTransferData.summary.totalEgp)} (${directTransferData.summary.totalEgp.toFixed(2)} ${currencyLabel})`
                      : `${directTransferData.summary.totalEgp.toFixed(2)} ${currencyLabel}`}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="font-extrabold flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-[#C89B3C]" />
                    <span>{tx('حساب الاستقبال (مصر إنستاباي / تحويل بنكي دولي):', 'Recipient Bank / InstaPay / International Wire:')}</span>
                  </p>
                  <div className="flex justify-between"><span className="text-slate-500">{tx('البنك:', 'Bank:')}</span><span className="font-bold">{directTransferData.bankDetails.bankName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">{tx('المستفيد:', 'Name:')}</span><span className="font-bold">{directTransferData.bankDetails.accountHolder}</span></div>
                  {directTransferData.bankDetails.instapayHandle && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">InstaPay:</span>
                      <div className="flex items-center gap-1.5">
                        <code dir="ltr" className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">{directTransferData.bankDetails.instapayHandle}</code>
                        <button type="button" onClick={() => handleCopy('c-ipa', directTransferData.bankDetails.instapayHandle)} className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          {copiedField === 'c-ipa' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  {directTransferData.bankDetails.iban && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">IBAN:</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <code dir="ltr" className="font-mono font-bold text-[11px] truncate text-[#0F5C5A] dark:text-[#C89B3C]">{directTransferData.bankDetails.iban}</code>
                        <button type="button" onClick={() => handleCopy('c-iban', directTransferData.bankDetails.iban)} className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                          {copiedField === 'c-iban' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                  {directTransferData.bankDetails.swiftCode && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">SWIFT / BIC:</span>
                      <div className="flex items-center gap-1.5">
                        <code dir="ltr" className="font-mono font-bold text-[#0F5C5A] dark:text-[#C89B3C]">{directTransferData.bankDetails.swiftCode}</code>
                        <button type="button" onClick={() => handleCopy('c-swift', directTransferData.bankDetails.swiftCode!)} className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          {copiedField === 'c-swift' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={senderReference}
                    onChange={(e) => setSenderReference(e.target.value)}
                    placeholder={tx('رقم مرجع التحويل (Reference ID)', 'Transfer Reference ID')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-mono text-left"
                  />
                  <input
                    type="text"
                    value={senderNameOrPhone}
                    onChange={(e) => setSenderNameOrPhone(e.target.value)}
                    placeholder={tx('اسم المحوِّل أو رقم الهاتف / إنستاباي', 'Sender name or phone / InstaPay')}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                  />
                </div>

                {bookingError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold">{bookingError}</div>
                )}

                <button
                  type="submit"
                  disabled={isProcessingBooking}
                  className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold hover:bg-[#157A77] transition disabled:opacity-50"
                >
                  {isProcessingBooking ? tx('جاري الإرسال...', 'Submitting...') : tx('تأكيد إرسال التحويل', 'Submit Transfer Confirmation')}
                </button>
              </form>
            ) : (
              <div className="space-y-4 text-xs">
                {/* 1. Format Selection */}
                <div>
                  <label className="font-bold text-slate-900 dark:text-white block mb-2">
                    {tx('1. اختر نوع الجلسة الاستشارية:', '1. Choose Session Format:')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'voice', label: tx('مكالمة صوتية حية', 'Voice Call'), icon: Phone },
                      { id: 'text', label: tx('محادثة كتابية سرية', 'Private Chat'), icon: MessageSquare },
                      { id: 'emergency', label: tx('استشارة طارئة فورا', 'Urgent Session'), icon: Zap }
                    ].map(f => {
                      const Icon = f.icon;
                      return (
                        <button
                          key={f.id}
                          onClick={() => setSelectedFormat(f.id as any)}
                          className={`p-3 rounded-2xl border font-bold flex items-center gap-2 transition ${
                            selectedFormat === f.id
                              ? 'border-[#0F5C5A] bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C]'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-[#C89B3C]" />
                          <span>{f.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Choose Time Slot */}
                <div>
                  <label className="font-bold text-slate-900 dark:text-white block mb-2">
                    {tx('2. اختر التاريخ والتوقيت المناسب:', '2. Choose Time Slot:')}
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {bookingConsultant.timeSlots.map((slot, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedTime(slot)}
                        className={`px-4 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
                          selectedTime === slot
                            ? 'bg-[#0F5C5A] text-white border-[#0F5C5A]'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Notes */}
                <div>
                  <label className="font-bold text-slate-900 dark:text-white block mb-1">
                    {tx('3. ملخص القضية أو الاستفسار (اختياري وسري):', '3. Case Summary (Optional & Confidential):')}
                  </label>
                  <textarea
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    placeholder={tx('اكتب باختصار الموضوع الذي تود مناقشته مع الاستشاري...', 'Briefly describe what you want to discuss...')}
                    className="w-full bg-slate-50 dark:bg-[#122625] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0F5C5A] h-20"
                  />
                </div>

                {/* 4. Pricing Breakdown & Payment Method */}
                {(() => {
                  const { finalPrice, discountReason } = getSessionEffectivePrice(bookingConsultant.sessionPrice, user, lang);
                  const vat = Number((finalPrice * 0.14).toFixed(2));
                  const total = Number((finalPrice + vat).toFixed(2));
                  return (
                    <div className="space-y-3">
                      <label className="font-bold text-slate-900 dark:text-white block">
                        {tx('4. ملخص التكلفة والدفع:', '4. Cost Summary & Payment:')}
                      </label>
                      <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-500">{tx('سعر الجلسة:', 'Session Fee:')}</span>
                          <span className="font-bold">{formatPrice(finalPrice)}</span>
                        </div>
                        {discountReason && (
                          <div className="text-[11px] font-bold text-emerald-600">{discountReason}</div>
                        )}
                        {finalPrice > 0 && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-slate-500">{tx('ضريبة القيمة المضافة (14%):', 'VAT (14%):')}</span>
                              <span className="font-bold">{formatPrice(vat, { exactEgpDecimals: true })}</span>
                            </div>
                            <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800 font-black text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
                              <span>{tx('الإجمالي المستحق:', 'Total Due:')}</span>
                              <span>
                                {currency !== 'EGP'
                                  ? `${formatPrice(total)} (${total} ${currencyLabel})`
                                  : `${total} ${currencyLabel}`}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      {finalPrice > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {directBank?.isConfigured && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('instapay')}
                                className={`p-2 rounded-xl border text-[11px] font-bold ${
                                  paymentMethod === 'instapay' ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]' : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                {tx('إنستاباي', 'InstaPay')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('bank_transfer')}
                                className={`p-2 rounded-xl border text-[11px] font-bold ${
                                  paymentMethod === 'bank_transfer' ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]' : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                {tx('تحويل بنكي', 'Bank Transfer')}
                              </button>
                            </>
                          )}
                          {(gatewayProvider === 'moyasar' || gatewayProvider === 'tap'
                            ? (['mada', 'applepay', 'card'] as const)
                            : (['card', 'wallet', 'applepay'] as const)
                          ).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setPaymentMethod(m)}
                              className={`p-2 rounded-xl border text-[11px] font-bold ${
                                paymentMethod === m ? 'border-[#0F5C5A] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F5C5A] dark:text-[#C89B3C]' : 'border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              {m === 'mada'
                                ? 'Mada'
                                : m === 'applepay'
                                  ? 'Apple Pay'
                                  : m === 'wallet'
                                    ? tx('محفظة إلكترونية', 'E-Wallet')
                                    : tx('بطاقة بنكية', 'Bank Card')}
                            </button>
                          ))}
                        </div>
                      )}

                      {bookingError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold text-xs">{bookingError}</div>
                      )}

                      <button
                        onClick={handleConfirmBooking}
                        disabled={isProcessingBooking}
                        className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-sm hover:bg-[#157A77] transition shadow-lg mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <CheckCircle className="w-4 h-4 text-[#C89B3C]" />
                        <span>
                          {isProcessingBooking
                            ? tx('جاري تأكيد الحجز والدفع...', 'Confirming booking...')
                            : !user.isAuthenticated
                              ? tx('تسجيل الدخول لإتمام الحجز', 'Sign In to Complete Booking')
                              : total === 0
                                ? tx('تأكيد الحجز (مشمول في باقة VIP)', 'Confirm Booking (Included in VIP)')
                                : paymentMethod === 'instapay' || paymentMethod === 'bank_transfer'
                                  ? tx(`عرض بيانات التحويل (${formatPrice(total)})`, `Show Transfer Details (${formatPrice(total)})`)
                                  : tx(`دفع ${formatPrice(total)} وتأكيد الجلسة`, `Pay ${formatPrice(total)} & Confirm`)}
                        </span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Audio Consultation Room Simulator Modal */}
      {activeLiveSession && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col p-4 sm:p-6 text-white animate-in fade-in">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
              <h3 className="font-extrabold text-sm sm:text-base">
                {tx('القاعة الصوتية الاستشارية المغلقة - ميثاق', 'Private Consultation Audio Room - Mithaq')}
              </h3>
              <span className="text-xs text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                <Headphones className="w-3 h-3" />
                {tx('مكالمة صوتية مشفّرة', 'Encrypted Voice')}
              </span>
            </div>

            <button
              onClick={() => setActiveLiveSession(null)}
              className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold transition"
            >
              {tx('مغادرة القاعة', 'Leave Room')}
            </button>
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 my-4 overflow-hidden">
            <div className="lg:col-span-2 bg-[#0B1A19] rounded-3xl relative overflow-hidden flex flex-col items-center justify-center border border-white/10 shadow-2xl min-h-[300px] p-6 text-center">
              <div className="relative">
                <div className="absolute -inset-4 rounded-full bg-[#C89B3C]/20 animate-ping"></div>
                <img
                  src={activeLiveSession.consultantAvatar}
                  alt=""
                  className="w-32 h-32 rounded-full object-cover ring-4 ring-[#C89B3C] relative z-10 shadow-xl"
                />
              </div>

              <h3 className="mt-6 font-extrabold text-xl text-white">{activeLiveSession.consultantName}</h3>
              <p className="text-xs text-[#C89B3C] font-bold mt-1">{activeLiveSession.consultantTitle}</p>

              <div className="inline-flex items-center gap-2 mt-4 px-3 py-1 bg-white/10 rounded-full text-[11px] text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span>{tx('جلسة تفاعلية محمية عبر اتصال HTTPS', 'Protected Interactive HTTPS Session')}</span>
              </div>

              <div className="mt-8 flex items-center gap-4 bg-black/60 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/10">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-3.5 rounded-2xl transition flex items-center gap-2 font-bold text-xs ${isMuted ? 'bg-rose-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white'}`}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  <span>{isMuted ? tx('مكتوم', 'Muted') : tx('الميكروفون', 'Mic')}</span>
                </button>

                <button
                  onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                  className={`p-3.5 rounded-2xl transition flex items-center gap-2 font-bold text-xs ${!isSpeakerOn ? 'bg-amber-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white'}`}
                >
                  {!isSpeakerOn ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  <span>{isSpeakerOn ? tx('السماعة', 'Speaker') : tx('مكتوم', 'Muted')}</span>
                </button>

                <button
                  onClick={() => setActiveLiveSession(null)}
                  className="p-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 transition text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Phone className="w-5 h-5 rotate-[135deg]" />
                  <span>{tx('إنهاء المكالمة', 'End Call')}</span>
                </button>
              </div>
            </div>

            <div className="bg-[#122625] rounded-3xl p-4 border border-white/10 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-sm text-[#C89B3C] pb-3 border-b border-white/10 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  <span>{tx('المحادثة المباشرة والملاحظات الجانبية', 'Live Session Notes & Chat')}</span>
                </h4>

                <div className="space-y-3 my-4 max-h-[350px] overflow-y-auto">
                  {liveChatMessages.map((msg, idx) => (
                    <div key={idx} className="bg-white/5 p-3 rounded-2xl border border-white/5 text-xs">
                      <div className="flex items-center justify-between text-[10px] text-[#C89B3C] mb-1 font-bold">
                        <span>{msg.sender}</span>
                        <span>{msg.time}</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">{msg.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendLiveMessage();
                }}
                className="flex items-center gap-2 pt-2 border-t border-white/10"
              >
                <input
                  type="text"
                  value={liveChatInput}
                  onChange={(e) => setLiveChatInput(e.target.value)}
                  placeholder={tx('ارسل ملاحظة للاستشاري أثناء الجلسة...', 'Send a note to the specialist...')}
                  className="flex-1 bg-white/10 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-[#C89B3C] border border-transparent"
                />
                <button type="submit" className="px-3 py-2 bg-[#C89B3C] text-slate-900 rounded-xl text-xs font-bold">
                  {tx('إرسال', 'Send')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
