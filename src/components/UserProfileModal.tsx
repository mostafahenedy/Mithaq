import React, { useState } from 'react';
import {
  Moon,
  Sun,
  X,
  Users,
  Bell,
  Mail,
  Phone,
  Check,
  Lock,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { User as UserType } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { formatApiError, clearAuthToken, apiFetch } from '../utils/authToken';

interface UserProfileModalProps {
  user: UserType;
  onClose: () => void;
  onUpdateUser: (updatedUser: UserType) => void;
  onAccountDeleted?: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  onClose,
  onUpdateUser,
  onAccountDeleted,
  darkMode,
  setDarkMode
}) => {
  const { isAr, tx } = useLanguage();
  const [userName, setUserName] = useState(user.name);
  const [newMemberName, setNewMemberName] = useState('');
  const [members, setMembers] = useState(user.familyMembers);

  // Notification Preferences State
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(true);
  const [notifySessions, setNotifySessions] = useState(true);
  const [notifyEmergency, setNotifyEmergency] = useState(true);

  const [notificationEmail, setNotificationEmail] = useState(user.email || 'user@mithaq.sa');
  const [notificationPhone, setNotificationPhone] = useState(user.phone || '+20 100 000 0001');
  const [isSavedAlert, setIsSavedAlert] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Account Deletion State
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleAddMember = () => {
    if (!newMemberName.trim()) return;
    const newM = {
      id: `mem-${Date.now()}`,
      name: newMemberName,
      relation: tx('ابن/ابنة', 'Child / Family'),
      age: 10
    };
    const updated = [...members, newM];
    setMembers(updated);
    setNewMemberName('');
    onUpdateUser({ ...user, familyMembers: updated, name: userName });
  };

  const handleSave = async () => {
    if (user.isAuthenticated) {
      try {
        await apiFetch('/api/auth/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: userName,
            email: notificationEmail,
            phone: notificationPhone
          })
        });
      } catch {
        // ignore network error and keep local state updated
      }
    }
    onUpdateUser({ ...user, name: userName, email: notificationEmail, phone: notificationPhone, familyMembers: members });
    setIsSavedAlert(true);
    setTimeout(() => {
      setIsSavedAlert(false);
      onClose();
    }, 800);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    setPasswordStatus(null);
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordStatus({ type: 'err', text: formatApiError(data, tx('تعذر تغيير كلمة المرور', 'Failed to update password'), isAr ? 'ar' : 'en') });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setPasswordStatus({ type: 'ok', text: tx('تم تغيير كلمة المرور بنجاح', 'Password updated successfully') });
    } catch {
      setPasswordStatus({ type: 'err', text: tx('حدث خطأ أثناء الاتصال بالخادم', 'Server connection error') });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await apiFetch('/api/auth/account', {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) {
        setDeleteError(formatApiError(data, tx('تعذر حذف الحساب', 'Failed to delete account'), isAr ? 'ar' : 'en'));
        return;
      }
      clearAuthToken();
      onAccountDeleted?.();
      onClose();
    } catch {
      setDeleteError(tx('حدث خطأ أثناء الاتصال بالخادم', 'Server connection error'));
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img src={user.avatar} alt="" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#C89B3C]" />
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{user.name}</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-[#0F5C5A] dark:text-[#C89B3C] font-extrabold">
                  {user.subscription === 'vip'
                    ? tx('باقة السكينة الشاملة (VIP)', 'Comprehensive Serenity (VIP)')
                    : user.subscription === 'plus'
                      ? tx('باقة ميثاق الذهبية الأسرية', 'Mithaq Family Gold (Plus)')
                      : tx('الباقة المجانية الأساسية', 'Basic Free Plan')}
                </span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">

          {/* General Name Edit */}
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {tx('اسم الحساب الكامل:', 'Full Account Name:')}
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F5C5A]"
            />
          </div>

          {/* NOTIFICATION PREFERENCES SECTION */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-[#C89B3C]" />
                <span>{tx('إعدادات وقنوات استقبال التنبيهات', 'Notification Channels & Preferences')}</span>
              </h4>
            </div>

            <div className="space-y-2 bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <Bell className="w-3.5 h-3.5 text-[#0F5C5A] dark:text-[#C89B3C]" />
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {tx('إشعارات التطبيق والموقع المباشرة', 'In-App & Live Notifications')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={notifyInApp}
                  onChange={(e) => setNotifyInApp(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5C5A] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {tx('البريد الإلكتروني الرسمي', 'Official Email')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5C5A] cursor-pointer"
                  />
                </div>
                {notifyEmail && (
                  <input
                    type="email"
                    dir="ltr"
                    value={notificationEmail}
                    onChange={(e) => setNotificationEmail(e.target.value)}
                    placeholder={tx('البريد لاستقبال التنبيهات...', 'Notification email...')}
                    className="w-full bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 text-left"
                  />
                )}
              </div>

              <div className="space-y-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {tx('رسائل الواتساب والـ SMS', 'WhatsApp & SMS Alerts')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifySms}
                    onChange={(e) => setNotifySms(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5C5A] cursor-pointer"
                  />
                </div>
                {notifySms && (
                  <input
                    type="text"
                    dir="ltr"
                    value={notificationPhone}
                    onChange={(e) => setNotificationPhone(e.target.value)}
                    placeholder="+20 100 000 0001"
                    className="w-full bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 text-left"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px] block">
                {tx('أنواع التنبيهات المفعّلة:', 'Enabled Alert Types:')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 cursor-pointer text-[11px] font-bold">
                  <input
                    type="checkbox"
                    checked={notifySessions}
                    onChange={(e) => setNotifySessions(e.target.checked)}
                    className="accent-[#0F5C5A]"
                  />
                  <span>{tx('حجوزات الاستشارات', 'Consultation Bookings')}</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 cursor-pointer text-[11px] font-bold">
                  <input
                    type="checkbox"
                    checked={notifyEmergency}
                    onChange={(e) => setNotifyEmergency(e.target.checked)}
                    className="accent-[#0F5C5A]"
                  />
                  <span>{tx('اتصالات الطوارئ العاجلة', 'Urgent Crisis Alerts')}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Family Members Management */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('أفراد الأسرة المضافون للحساب:', 'Family Members on Account:')}</span>
            </h4>

            <div className="space-y-1.5">
              {members.map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{m.name}</span>
                  <span className="text-[10px] text-slate-400">{m.relation}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder={tx('اسم فرد الأسرة...', 'Family member name...')}
                className="flex-1 bg-slate-50 dark:bg-white/5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs"
              />
              <button
                type="button"
                onClick={handleAddMember}
                className="px-3 py-2 rounded-xl bg-[#0F5C5A] text-white font-bold text-xs"
              >
                {tx('إضافة', 'Add')}
              </button>
            </div>
          </div>

          {/* Theme Switcher */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {tx('مظهر التطبيق (الوضع الداكن):', 'App Theme (Dark Mode):')}
            </span>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center gap-2 font-bold"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0F5C5A]" />}
              <span>{darkMode ? tx('الوضع النهاري', 'Light Mode') : tx('الوضع الداكن', 'Dark Mode')}</span>
            </button>
          </div>

          {isSavedAlert && (
            <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center gap-2 justify-center">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{tx('تم حفظ إعدادات الحساب والتنبيهات بنجاح!', 'Account & notification settings saved!')}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-xs hover:bg-[#157A77] transition shadow-md mt-2"
          >
            {tx('حفظ التغييرات', 'Save Changes')}
          </button>

          {/* Authenticated Security Actions: Change Password + Full Account/Data Deletion */}
          {user.isAuthenticated && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <form onSubmit={handleChangePassword} className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800">
                <h4 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0F5C5A] dark:text-[#C89B3C]" />
                  <span>{tx('تغيير كلمة المرور', 'Change Password')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="password"
                    dir="ltr"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={tx('كلمة المرور الحالية', 'Current password')}
                    className="bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-left"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={tx('كلمة المرور الجديدة', 'New password')}
                    className="bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-left"
                  />
                </div>
                {passwordStatus && (
                  <p className={`text-[11px] font-bold ${passwordStatus.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {passwordStatus.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {isChangingPassword ? tx('جاري التحديث...', 'Updating...') : tx('تحديث كلمة المرور', 'Update Password')}
                </button>
              </form>

              <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h4 className="font-extrabold text-xs text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{tx('حذف الحساب وجميع البيانات نهائياً', 'Permanently Delete Account & Data')}</span>
                    </h4>
                    <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                      {isAr
                        ? 'يحذف حسابك، سجل الأحداث الأسرية، ومحادثات مستشارك الذكي المحفوظة من قاعدة البيانات بشكل لا يمكن التراجع عنه.'
                        : 'Permanently removes your account, family event logs, and saved Smart Advisor conversations from the database.'}
                    </p>
                  </div>
                </div>

                {deleteError && (
                  <p className="text-[11px] font-bold text-rose-700">{deleteError}</p>
                )}

                {!confirmDeleteOpen ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-extrabold hover:bg-rose-100 dark:hover:bg-rose-900/40"
                  >
                    {tx('طلب حذف الحساب والبيانات', 'Request Account Deletion')}
                  </button>
                ) : (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 space-y-2">
                    <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{tx('هل أنت متأكد من الحذف النهائي لجميع بياناتك؟', 'Are you sure you want to permanently delete all your data?')}</span>
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isDeletingAccount}
                        onClick={handleDeleteAccount}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold hover:bg-rose-700 disabled:opacity-50"
                      >
                        {isDeletingAccount ? tx('جاري الحذف...', 'Deleting...') : tx('تأكيد الحذف النهائي', 'Confirm Final Delete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold"
                      >
                        {tx('إلغاء', 'Cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
