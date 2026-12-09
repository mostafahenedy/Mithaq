import React, { useState } from 'react';
import { ShieldCheck, Lock, PhoneCall, Mail, MapPin, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const Footer: React.FC = () => {
  const { isAr, tx } = useLanguage();
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | 'security' | null>(null);

  return (
    <footer className="bg-[#0B1A19] text-white pt-16 pb-8 border-t border-[#0F5C5A]/30">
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
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300">
                <Lock className="w-3.5 h-3.5 text-[#C89B3C]" />
                <span>{tx('اتصال مشفر HTTPS وجلسات محمية', 'Encrypted HTTPS & Protected Sessions')}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C89B3C]" />
                <span>{tx('حق الحذف الكامل لبيانات الحساب', 'Full Account Data Deletion Right')}</span>
              </div>
            </div>
          </div>

          {/* Quick Links 1 */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('الخدمات الرئيسية', 'Core Services')}</h4>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li><a href="#counseling" className="hover:text-white transition">{tx('حجز استشارة أسرية', 'Book Family Consultation')}</a></li>
              <li><a href="#parenting" className="hover:text-white transition">{tx('دليل التربية الإيجابية', 'Positive Parenting Guide')}</a></li>
              <li><a href="#marriage" className="hover:text-white transition">{tx('استشارات العلاقات الزوجية', 'Marital Counseling')}</a></li>
              <li><a href="#mental-health" className="hover:text-white transition">{tx('برامج الدعم النفسي', 'Mental Wellness Programs')}</a></li>
              <li><a href="#anis" className="hover:text-white transition">{tx('مستشارك الأسري الذكي', 'Smart Family Advisor')}</a></li>
              <li><a href="#tests" className="hover:text-white transition">{tx('اختبار لغات الحب الخمس', '5 Love Languages Assessment')}</a></li>
            </ul>
          </div>

          {/* Quick Links 2 */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('الأكاديمية والمعرفة', 'Academy & Knowledge')}</h4>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li><a href="#courses" className="hover:text-white transition">{tx('دورات الأكاديمية والمشاريع', 'Academy Courses & Programs')}</a></li>
              <li><a href="#audio-library" className="hover:text-white transition">{tx('المكتبة الصوتية والبودكاست', 'Audio Library & Podcasts')}</a></li>
              <li><a href="#articles" className="hover:text-white transition">{tx('مكتبة المقالات الاستشارية', 'Counseling Articles Library')}</a></li>
              <li><a href="#community" className="hover:text-white transition">{tx('مجتمع الأسرة الآمن', 'Safe Family Community')}</a></li>
              <li><a href="#goals" className="hover:text-white transition">{tx('تحديات الأهداف الأسرية', 'Family Goal Challenges')}</a></li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-sm font-bold text-[#C89B3C] mb-4">{tx('التواصل والدعم', 'Contact & Support')}</h4>
            <ul className="space-y-3 text-xs text-slate-300">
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
              <p className="text-[11px] text-slate-400 mb-2">{tx('حمل تطبيق ميثاق على الجوال:', 'Get Mithaq on Mobile:')}</p>
              <div className="flex gap-2">
                <div className="px-3 py-1.5 rounded-lg bg-white/10 text-[10px] font-bold text-center border border-white/10 flex-1 hover:bg-white/20 cursor-pointer">
                  App Store
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-white/10 text-[10px] font-bold text-center border border-white/10 flex-1 hover:bg-white/20 cursor-pointer">
                  Google Play
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>{tx('© 2026 منصة ميثاق الأسرية. جميع الحقوق محفوظة.', '© 2026 Mithaq Family Platform. All rights reserved.')}</p>
          <div className="flex items-center gap-6">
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

      {/* Policy & Data Retention Modal */}
      {policyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-black text-base text-[#0F5C5A] dark:text-[#C89B3C]">
                {policyModal === 'privacy'
                  ? tx('سياسة الخصوصية والاحتفاظ بالبيانات وحذفها', 'Privacy, Data Retention & Deletion Policy')
                  : policyModal === 'terms'
                    ? tx('الشروط والأحكام وحدود الإرشاد الذكي', 'Terms & AI Guidance Boundaries')
                    : tx('أمان البيانات والمعلومات التقني', 'Technical Data Security')}
              </h3>
              <button onClick={() => setPolicyModal(null)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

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
                <p><strong>{tx('3. الاشتراكات والفواتير:', '3. Subscriptions & Invoices:')}</strong> {tx('الأسعار بالجنيه المصري وتخضع لضريبة القيمة المضافة 14% وفق الفاتورة الصادرة.', 'Prices are in EGP and subject to 14% VAT as shown on your issued invoice.')}</p>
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
