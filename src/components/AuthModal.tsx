import React, { useState } from 'react';
import { X, Lock, Mail, User as UserIcon, Phone, ShieldCheck, LogIn, UserPlus, Sparkles, KeyRound, ArrowRight } from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { setAuthToken, formatApiError, apiFetch } from '../utils/authToken';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: Partial<User>) => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialMode = 'login'
}) => {
  const { isAr, tx } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+20 10 ');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devResetCode, setDevResetCode] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setLoading(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(formatApiError(data, tx('تعذر تسجيل الدخول', 'Could not sign in'), isAr ? 'ar' : 'en'));
        return;
      }
      if (data.token) {
        setAuthToken(data.token);
      }
      onAuthSuccess({ ...data.user, isAuthenticated: true });
      onClose();
    } catch {
      setError(tx('حدث خطأ في الاتصال بالخادم', 'Server connection error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (mode === 'login') {
      await submitLogin(email, password);
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      try {
        const res = await apiFetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) {
          setError(formatApiError(data, tx('تعذر إرسال طلب الاستعادة', 'Could not send recovery request'), isAr ? 'ar' : 'en'));
          return;
        }
        setInfoMessage(data.message || tx('تم إنشاء رمز الاستعادة', 'Recovery code generated'));
        if (data.devResetCode) {
          setDevResetCode(data.devResetCode);
          setResetCode(data.devResetCode);
        }
        setMode('reset');
      } catch {
        setError(tx('حدث خطأ في الاتصال بالخادم', 'Server connection error'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        const res = await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: resetCode, newPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          setError(formatApiError(data, tx('تعذر تحديث كلمة المرور', 'Could not update password'), isAr ? 'ar' : 'en'));
          return;
        }
        setDevResetCode(null);
        setInfoMessage(data.message || tx('تم تغيير كلمة المرور بنجاح', 'Password updated successfully'));
        setPassword('');
        setMode('login');
      } catch {
        setError(tx('حدث خطأ في الاتصال بالخادم', 'Server connection error'));
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(formatApiError(data, tx('تعذر إنشاء الحساب', 'Could not create account'), isAr ? 'ar' : 'en'));
        return;
      }
      if (data.token) {
        setAuthToken(data.token);
      }
      onAuthSuccess({ ...data.user, isAuthenticated: true });
      onClose();
    } catch {
      setError(tx('حدث خطأ في الاتصال بالخادم', 'Server connection error'));
    } finally {
      setLoading(false);
    }
  };

  const iconPos = isAr ? 'right-3' : 'left-3';
  const inputPad = isAr ? 'pr-9 pl-3' : 'pl-9 pr-3';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F5C5A] text-[#C89B3C] font-black text-lg flex items-center justify-center">
              {isAr ? 'م' : 'M'}
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {mode === 'login'
                  ? tx('تسجيل الدخول إلى ميثاق', 'Sign In to Mithaq')
                  : mode === 'register'
                    ? tx('إنشاء حساب أسري جديد', 'Create Family Account')
                    : tx('استعادة كلمة المرور', 'Password Recovery')}
              </h3>
              <p className="text-[11px] text-slate-500">
                {tx('حساب موثق مرتبط بقاعدة البيانات وبوابة الدفع', 'Verified account synced with database & payments')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') ? (
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); setInfoMessage(null); }}
              className={`py-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
                mode === 'login' ? 'bg-[#0F5C5A] text-white shadow' : 'text-slate-500'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{tx('تسجيل الدخول', 'Sign In')}</span>
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); setInfoMessage(null); }}
              className={`py-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
                mode === 'register' ? 'bg-[#0F5C5A] text-white shadow' : 'text-slate-500'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{tx('حساب جديد', 'Sign Up')}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); setInfoMessage(null); }}
            className="text-xs font-bold text-[#0F5C5A] dark:text-[#C89B3C] flex items-center gap-1"
          >
            <ArrowRight className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
            <span>{tx('العودة لتسجيل الدخول', 'Back to Sign In')}</span>
          </button>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold space-y-1">
            <p>{infoMessage}</p>
            {devResetCode && (
              <p className="font-mono text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
                {tx('رمز التحقق التجريبي:', 'Dev Reset Code:')} {devResetCode}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === 'register' && (
            <>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('الاسم الكامل', 'Full Name')}
                </label>
                <div className="relative">
                  <UserIcon className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tx('مثال: أحمد محمد', 'e.g. Ahmed Mohamed')}
                    className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white`}
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('رقم الهاتف', 'Phone Number')}
                </label>
                <div className="relative">
                  <Phone className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
                  <input
                    type="text"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-left`}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {tx('البريد الإلكتروني', 'Email Address')}
            </label>
            <div className="relative">
              <Mail className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-left`}
              />
            </div>
          </div>

          {(mode === 'login' || mode === 'register') && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  {tx('كلمة المرور', 'Password')}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); setInfoMessage(null); }}
                    className="text-[11px] font-bold text-[#0F5C5A] dark:text-[#C89B3C] hover:underline"
                  >
                    {tx('نسيت كلمة المرور؟', 'Forgot password?')}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-left`}
                />
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('رمز التحقق (6 أرقام)', 'Verification Code (6 digits)')}
                </label>
                <div className="relative">
                  <KeyRound className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-left font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('كلمة المرور الجديدة', 'New Password')}
                </label>
                <div className="relative">
                  <Lock className={`w-4 h-4 text-slate-400 absolute ${iconPos} top-3`} />
                  <input
                    type="password"
                    dir="ltr"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    className={`w-full ${inputPad} py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-left`}
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] hover:bg-[#157A77] text-white font-black text-xs transition shadow-md disabled:opacity-50"
          >
            {loading
              ? tx('جاري المعالجة...', 'Processing...')
              : mode === 'login'
                ? tx('دخول للحساب', 'Sign In')
                : mode === 'register'
                  ? tx('إنشاء الحساب والبدء بالباقة المجانية', 'Create Free Account')
                  : mode === 'forgot'
                    ? tx('إرسال رمز استعادة كلمة المرور', 'Send Recovery Code')
                    : tx('تعيين كلمة المرور الجديدة', 'Set New Password')}
          </button>
        </form>

        {/* Quick Demo Access Section for Testing Roles */}
        {mode === 'login' && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>{tx('دخول سريع لاختبار الصلاحيات (حسابات مسجلة في القاعدة):', 'Quick role sign-in for testing:')}</span>
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => submitLogin('user@mithaq.sa', 'Mithaq@2026')}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200"
              >
                {tx('مستخدم (مجاني)', 'User (Free)')}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitLogin('consultant@mithaq.sa', 'Expert@2026')}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200"
              >
                {tx('مستشار خبير', 'Consultant')}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitLogin('admin@mithaq.sa', 'Admin@2026')}
                className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 border border-[#C89B3C]/40 text-[11px] font-black text-amber-900 dark:text-[#C89B3C] flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>{tx('مدير المنصة', 'Admin')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
