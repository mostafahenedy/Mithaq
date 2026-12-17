import React, { useState } from 'react';
import { ShieldCheck, Lock, PhoneCall, Mail, MapPin, X, FileCheck2, ExternalLink } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface FooterProps {
  onNavigateToTab?: (tabId: string) => void;
  onOpenSmartAdvisor?: () => void;
  onOpenMobileAccess?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateToTab,
  onOpenSmartAdvisor,
  onOpenMobileAccess
}) => {
  const { isAr, tx } = useLanguage();
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | 'security' | 'verification' | null>(null);

  const handleTabNav = (tabId: string) => {
    if (onNavigateToTab) {
      onNavigateToTab(tabId);
    }
  };

  const primaryServices = [
    { tabId: 'tests', label: tx('اختبار لغات الحب الخمس', '5 Love Languages Assessment') },
    { tabId: 'counseling', label: tx('حجز استشارة أسرية', 'Book Family Consultation') },
    { tabId: 'parenting', label: tx('دليل التربية الإيجابية', 'Positive Parenting Guide') },
    { tabId: 'marriage', label: tx('استشارات العلاقات الزوجية', 'Marital Counseling') },
    { tabId: 'relationship-analysis', label: tx('تحليل الحوارات الزوجية', 'Dialogue & Tone Analysis') },
    { tabId: 'mental-health', label: tx('برامج الدعم النفسي', 'Mental Wellness Programs') }
  ];

  const knowledgeServices = [
    { tabId: 'academy', label: tx('دورات الأكاديمية والمشاريع', 'Academy Courses & Programs') },
    { tabId: 'audio-library', label: tx('المكتبة الصوتية والبودكاست', 'Audio Library & Podcasts') },
    { tabId: 'articles', label: tx('مكتبة المقالات الاستشارية', 'Counseling Articles & Books') },
    { tabId: 'community', label: tx('مجتمع الأسرة الآمن', 'Safe Family Community') },
    { tabId: 'goals', label: tx('تحديات الأهداف الأسرية', 'Family Goal Challenges') },
    { tabId: 'family-timeline', label: tx('سجل الأسرة الزمني', 'Family Timeline') }
  ];

  return (
    <footer className="bg-[#0B1A19] text-white pt-16 pb-8 border-t border-[#0F5C5A]/40 rounded-t-3xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">

          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F5C5A] border border-[#C89B3C]/40 text-[#C89B3C] font-black text-2xl flex items-center justify-center">
                {isAr ? 'م' : 'M'}
              </div>
              <span className="text-2xl font-extrabold text-white tracking-wide">
                {tx('ميثاق', 'Mithaq')}
              </span>
            </div>
            <p className="text-[#C89B3C] text-sm font-semibold">
              {tx('ميثاق... حيث يبدأ التفاهم.', 'Mithaq... Where understanding begins.')}
            </p>
            <p className="text-slate-300 text-xs leading-relaxed max-w-md">
              {tx(
                'منصة رقمية متكاملة لتمكين الأسرة العربية وتوثيق تطور علاقاتها وبناء تواصل زوجي وتربوي متين بخصوصية محفوظة.',
                'An integrated digital platform empowering families to document relationship growth and build healthy marital and parenting communication with protected privacy.'
              )}
            </p>

            {/* Compliance & Trust Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F5C5A]/40 border border-white/15 text-[11px] text-white">
                <Lock className="w-3.5 h-3.5 text-[#C89B3C]" />
                <span>{tx('اتصال مشفر HTTPS وجلسات محمية', 'Encrypted HTTPS & Protected Sessions')}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F5C5A]/40 border border-white/15 text-[11px] text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C89B3C]" />
                <span>{tx('حق الحذف الكامل لبيانات الحساب', 'Full Account Data Deletion Right')}</span>
              </div>
            </div>
          </div>

          {/* Quick Links 1 — Sequential Dark-Background White Service Titles */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('الخدمات الأساسية', 'Core Services')}</h4>
            <ul className="space-y-2 text-xs">
              {primaryServices.map((item, idx) => (
                <li key={item.tabId}>
                  <button
                    type="button"
                    onClick={() => handleTabNav(item.tabId)}
                    className={`w-full px-3 py-2 rounded-xl bg-[#0F5C5A]/65 hover:bg-[#0F5C5A] border border-white/10 hover:border-[#C89B3C]/60 text-white font-bold transition flex items-center gap-2 ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  >
                    <span className="text-[11px] font-black text-white/85 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[#F5D06B] text-xs sm:text-[13px] font-black">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links 2 — Sequential Academy & Community Services */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('الأكاديمية والمعرفة', 'Academy & Knowledge')}</h4>
            <ul className="space-y-2 text-xs">
              {knowledgeServices.map((item, idx) => (
                <li key={item.tabId}>
                  <button
                    type="button"
                    onClick={() => handleTabNav(item.tabId)}
                    className={`w-full px-3 py-2 rounded-xl bg-[#0F5C5A]/65 hover:bg-[#0F5C5A] border border-white/10 hover:border-[#C89B3C]/60 text-white font-bold transition flex items-center gap-2 ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                  >
                    <span className="text-[11px] font-black text-white/85 shrink-0">
                      {String(primaryServices.length + idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[#F5D06B] text-xs sm:text-[13px] font-black">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact, Always-Available Smart Advisor & Mobile */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('التواصل والدعم', 'Contact & Support')}</h4>

            {onOpenSmartAdvisor && (
              <button
                type="button"
                onClick={onOpenSmartAdvisor}
                className={`w-full mb-4 p-3 rounded-2xl bg-gradient-to-r from-[#0F5C5A] to-[#147471] border border-[#C89B3C] text-white shadow-lg hover:brightness-110 transition ${
                  isAr ? 'text-right' : 'text-left'
                }`}
              >
                <span className="text-[10px] font-black text-[#E8C56E] block">
                  {tx('متاح في أي وقت وتخصص', 'Always Available 24/7')}
                </span>
                <span className="text-xs font-black text-white block mt-0.5">
                  {tx('تحدث مع مستشارك الأسري الذكي', 'Open Smart Family Advisor')}
                </span>
              </button>
            )}

            <ul className="space-y-3 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#C89B3C] shrink-0" />
                <a href="tel:+201009414260" dir="ltr" className="hover:text-white transition">
                  +201009414260
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C89B3C] shrink-0" />
                <a href="mailto:mhenedy87@gmail.com" dir="ltr" className="hover:text-white transition">
                  mhenedy87@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C89B3C] shrink-0" />
                <span>{tx('جمهورية مصر العربية - القاهرة', 'Cairo, Egypt')}</span>
              </li>
            </ul>

            <div className="mt-6 pt-4 border-t border-white/10">
              <p className="text-[11px] text-slate-300 mb-2">{tx('حمل تطبيق ميثاق على الجوال:', 'Get Mithaq on Mobile:')}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMobileAccess?.()}
                  className="px-3 py-1.5 rounded-lg bg-[#0F5C5A] text-white text-[10px] font-bold text-center border border-white/15 flex-1 hover:border-[#C89B3C] transition cursor-pointer"
                >
                  App Store
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMobileAccess?.()}
                  className="px-3 py-1.5 rounded-lg bg-[#0F5C5A] text-white text-[10px] font-bold text-center border border-white/15 flex-1 hover:border-[#C89B3C] transition cursor-pointer"
                >
                  Google Play
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>
            {tx(
              '© 2026 منصة وتطبيق ميثاق الأسرية — جميع الحقوق الفكرية والبرمجية محفوظة للمؤسس مصطفى هنيدي.',
              '© 2026 Mithaq Family Platform & App — All IP & software rights reserved to Founder Mustafa Henedy.'
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <button type="button" onClick={() => setPolicyModal('verification')} className="text-[#F5D06B] hover:text-white font-bold flex items-center gap-1">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>{tx('توثيق المنصة والملكية', 'Platform Verification & IP')}</span>
            </button>
            <button type="button" onClick={() => setPolicyModal('privacy')} className="hover:text-white">
              {tx('سياسة الخصوصية وحذف البيانات', 'Privacy & Data Deletion')}
            </button>
            <button type="button" onClick={() => setPolicyModal('terms')} className="hover:text-white">
              {tx('الشروط وحدود الإرشاد', 'Terms & Guidance Limits')}
            </button>
            <button type="button" onClick={() => setPolicyModal('security')} className="hover:text-white">
              {tx('أمان البيانات والمعلومات', 'Data Security')}
            </button>
          </div>
        </div>
      </div>

      {/* Policy, Data Retention & Verification Modal */}
      {policyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-black text-base text-[#0F5C5A] dark:text-[#C89B3C]">
                {policyModal === 'verification'
                  ? tx('وثيقة اعتماد المنصة وحقوق الملكية والتطبيق', 'Platform & App Verification & IP Record')
                  : policyModal === 'privacy'
                    ? tx('سياسة الخصوصية والاحتفاظ بالبيانات وحذفها', 'Privacy, Data Retention & Deletion Policy')
                    : policyModal === 'terms'
                      ? tx('الشروط والأحكام وحدود الإرشاد الذكي', 'Terms & AI Guidance Boundaries')
                      : tx('أمان البيانات والمعلومات التقني', 'Technical Data Security')}
              </h3>
              <button onClick={() => setPolicyModal(null)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {policyModal === 'verification' && (
              <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <div className="p-3.5 rounded-2xl bg-[#0F5C5A]/10 dark:bg-[#0F5C5A]/25 border border-[#C89B3C]/40 space-y-1.5">
                  <p><strong>{tx('اسم المنصة والتطبيق:', 'Platform & App Name:')}</strong> {tx('منصة وتطبيق ميثاق الأسرية (Mithaq)', 'Mithaq Family Guidance Platform & App')}</p>
                  <p><strong>{tx('المؤسس ومالك الحقوق الفكرية:', 'Founder & IP Owner:')}</strong> {tx('مصطفى هنيدي', 'Mustafa Henedy')}</p>
                  <p><strong>{tx('البريد الرسمي للتوثيق والدعم:', 'Official Verification Email:')}</strong> <span dir="ltr">mhenedy87@gmail.com</span></p>
                  <p><strong>{tx('نطاق الحماية:', 'Protected Assets:')}</strong> {tx('العلامة والهوية البصرية، الشيفرة البرمجية، منظومة المستشارين الأربعة، وسلسلة «قصص واقعية» الصوتية.', 'Brand identity, source code, 4 specialized AI advisor modules, and Real-Life Stories audio series.')}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="font-black text-[#0F5C5A] dark:text-[#F5D06B]">
                    {tx('الروابط القانونية المعتمدة لتوثيق المتاجر (Google Play / App Store):', 'Public Store Verification Endpoints:')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a href="/privacy" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold hover:text-[#0F5C5A] dark:hover:text-[#F5D06B]">
                      <span>/privacy</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a href="/terms" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold hover:text-[#0F5C5A] dark:hover:text-[#F5D06B]">
                      <span>/terms</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a href="/.well-known/assetlinks.json" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold hover:text-[#0F5C5A] dark:hover:text-[#F5D06B]">
                      <span>assetlinks.json</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <p>
                  <strong>{tx('مسار التوثيق الرسمي:', 'Official Registration Checklist:')}</strong>{' '}
                  {tx(
                    '1) إيداع البرمجية وحقوق النشر في مكتب الملكية الفكرية بهيئة ITIDA في مصر، 2) تسجيل العلامة التجارية «ميثاق»، 3) ربط نطاق رسمي بشهادة SSL وإدراج بصمة التطبيق في Google Play Console و Apple Developer.',
                    '1) Register software copyright with ITIDA IP office, 2) Trademark the Mithaq name/logo, 3) Bind a custom SSL domain and add your Play Store SHA-256 fingerprint.'
                  )}
                </p>
              </div>
            )}

            {policyModal === 'privacy' && (
              <div className="space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p><strong>{tx('1. البيانات المخزنة:', '1. Stored Data:')}</strong> {tx('نحتفظ فقط ببيانات الحساب الأساسية، سجل المواقف الأسرية الذي تضيفه، محادثات مستشارك الذكي للمشتركين، وسجل الحجوزات والفواتير.', 'We store only essential account info, your Family Timeline logs, Smart Advisor chat history for members, and booking/invoice records.')}</p>
                <p><strong>{tx('2. عدم بيع البيانات:', '2. No Data Selling:')}</strong> {tx('لا تُشارك بيانات الأسرة أو المحادثات مع أي أطراف تسويقية.', 'Family records and chats are never shared with marketing third parties.')}</p>
                <p><strong>{tx('3. الاحتفاظ والحذف النهائي:', '3. Retention & Permanent Deletion:')}</strong> {tx('يمكنك مسح سجل محادثات مستشارك الذكي في أي وقت، أو حذف حسابك وجميع السجلات المرتبطة به نهائياً وفوراً من داخل نافذة «إعدادات الحساب».', 'You can clear your Smart Advisor chat history anytime or permanently delete your account and all associated records from Account Settings.')}</p>
              </div>
            )}

            {policyModal === 'terms' && (
              <div className="space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p><strong>{tx('1. طبيعة الخدمة:', '1. Scope of Service:')}</strong> {tx('ميثاق منصة للإرشاد الأسري والتربوي والتوعية وتحسين الحوار. لا تقدم المنصة تشخيصاً طبياً أو علاجاً نفسياً أو علاجاً للإدمان أو وصفاً للأدوية، ولا تحل محل المختص المرخص.', 'Mithaq provides family and parenting guidance, education, and communication support. It does not diagnose, provide psychotherapy or addiction treatment, prescribe medication, or replace a licensed professional.')}</p>
                <p><strong>{tx('2. الإحالة والطوارئ:', '2. Referrals & Emergencies:')}</strong> {tx('عند وجود عنف أو خطر على النفس أو الآخرين أو أعراض شديدة، أوقف المحادثة واطلب مساعدة مختص مرخص أو جهة طوارئ فوراً. في مصر: النجدة 122، الدعم النفسي 16328، نجدة الطفل 16000.', 'For violence, risk of harm, or severe symptoms, stop the chat and contact a licensed professional or emergency service immediately. In Egypt: Police 122, Mental Health Hotline 16328, Child Helpline 16000.')}</p>
                <p><strong>{tx('3. مجانية الخدمات والجلسات الخاصة:', '3. Free Access & Optional Sessions:')}</strong> {tx('جميع الأدوات الرقمية والنماذج الذكية الأربعة مجانية بالكامل للأسرة (30 رسالة يومياً) بدعم من الرعايات والإعلانات المنضبطة، بينما تظل الجلسات الفردية المباشرة مع مستشار بشري اختيارية حسب الحجز.', 'All digital tools and the 4 specialized AI advisors are 100% free (30 daily messages) supported by ethical ads/sponsors; optional 1-on-1 live human sessions are booked separately.')}</p>
              </div>
            )}

            {policyModal === 'security' && (
              <div className="space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p><strong>{tx('1. حماية النقل والجلسات:', '1. Transport & Session Protection:')}</strong> {tx('تُرسل جميع الطلبات عبر اتصال HTTPS المشفر، وتُدار الجلسات بملفات تعريف ارتباط محمية (HttpOnly + توقيع HMAC).', 'All requests use encrypted HTTPS, and sessions are managed via protected HttpOnly cookies signed with HMAC.')}</p>
                <p><strong>{tx('2. كلمات المرور والمدفوعات:', '2. Passwords & Payments:')}</strong> {tx('تُحفظ كلمات المرور بتجزئة scrypt مشفرة، وتُعالج بيانات البطاقات البنكية مباشرة على خوادم مزود الدفع المعتمد (Kashier) دون تخزين أرقام البطاقات لدينا.', 'Passwords use salted scrypt hashing, and card payments are processed directly by the payment provider (Kashier) without storing card numbers.')}</p>
                <p><strong>{tx('3. فصل الصلاحيات:', '3. Role Separation:')}</strong> {tx('يتم التحقق من صلاحيات المستخدم والمستشار والإدارة في الخادم لكل طلب.', 'User, consultant, and admin permissions are verified server-side on every request.')}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              className="w-full py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-bold text-xs"
            >
              {tx('إغلاق', 'Close')}
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
