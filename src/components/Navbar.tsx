import React, { useState } from 'react';
import { 
  Sparkles, 
  Smartphone, 
  Monitor, 
  UserCheck, 
  ShieldAlert, 
  Bell, 
  Search, 
  Globe, 
  Moon, 
  Sun, 
  User as UserIcon, 
  Menu, 
  X,
  HeartHandshake,
  Calendar,
  BookOpen,
  MessageSquare,
  Award,
  Video,
  Headphones,
  Crown,
  LogIn,
  LogOut,
  Languages,
  Landmark
} from 'lucide-react';
import { ViewMode, User } from '../types';
import { getTierShortBadge } from '../utils/entitlements';
import { MITHAQ_LOGO_SRC } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { useLanguage } from '../contexts/LanguageContext';
import { SUPPORTED_CURRENCIES, SupportedCurrency } from '../utils/currency';

interface NavbarProps {
  currentView?: ViewMode;
  onSelectView?: (mode: ViewMode) => void;
  activeSystem?: 'web' | 'ios' | 'android' | 'landing' | 'consultant-panel' | 'admin';
  setActiveSystem?: (sys: 'web' | 'ios' | 'android' | 'landing' | 'consultant-panel' | 'admin') => void;
  activeTab: string;
  onSelectTab?: (tab: string) => void;
  setActiveTab?: (tab: any) => void;
  user: User;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onOpenProfile?: () => void;
  onOpenAnisModal?: () => void;
  onOpenMobileModal?: () => void;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onSelectView,
  activeSystem,
  setActiveSystem,
  activeTab,
  onSelectTab,
  setActiveTab,
  user,
  darkMode = false,
  onToggleDarkMode,
  onOpenProfile,
  onOpenAnisModal,
  onOpenMobileModal,
  onOpenAuth,
  onLogout
}) => {
  const { lang, isAr, toggleLang, tx, currency, setCurrency } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Computed effective view mode
  const effectiveView: ViewMode = currentView || (
    activeSystem === 'ios' || activeSystem === 'android' 
      ? 'mobile' 
      : activeSystem === 'admin' 
        ? 'admin-panel' 
        : activeSystem === 'landing' 
          ? 'landing' 
          : activeSystem === 'consultant-panel' 
            ? 'consultant-panel' 
            : 'app'
  );

  const handleSelectView = (mode: ViewMode) => {
    if (onSelectView) {
      onSelectView(mode);
    }
    if (setActiveSystem) {
      if (mode === 'landing') setActiveSystem('landing');
      else if (mode === 'app') setActiveSystem('web');
      else if (mode === 'mobile') setActiveSystem('ios');
      else if (mode === 'consultant-panel') setActiveSystem('consultant-panel');
      else if (mode === 'admin-panel') setActiveSystem('admin');
      else setActiveSystem('web');
    }
  };

  const handleSelectTab = (tabId: string) => {
    if (onSelectTab) {
      onSelectTab(tabId);
    }
    if (setActiveTab) {
      setActiveTab(tabId);
    }
  };

  const navTabs = [
    { id: 'companion-journey', label: tx('رحلة التفاهم (البداية)', 'Understanding Journey'), icon: Sparkles },
    { id: 'family-dashboard', label: tx('لوحة تحكم الأسرة', 'Family Dashboard'), icon: HeartHandshake },
    { id: 'community', label: tx('مجتمع الأسرة الآمن', 'Safe Community'), icon: MessageSquare },
    { id: 'counseling', label: tx('مستشارو ميثاق', 'Consultants'), icon: UserCheck },
    { id: 'relationship-analysis', label: tx('تحليل الحوار', 'Dialogue Analysis'), icon: Headphones },
    { id: 'couples-mode', label: tx('نمط الشريكين', 'Couples Mode'), icon: HeartHandshake },
    { id: 'child-profile', label: tx('ملف الأطفال', 'Child Profile'), icon: BookOpen },
    { id: 'family-timeline', label: tx('سجل الأسرة', 'Family Timeline'), icon: Calendar },
    {
      id: 'monetization',
      label: user.role === 'admin'
        ? tx('الإعلانات والأرباح', 'Ads & Revenue')
        : tx('الإعلانات والرعاة', 'Ads & Sponsors'),
      icon: Crown
    }
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F3]/90 dark:bg-[#0B1A19]/90 backdrop-blur-md border-b border-[#0F5C5A]/10 dark:border-white/10 transition-colors">
      {/* Top System Switcher Banner (Enterprise Preview Bar) */}
      <div className="bg-[#0F5C5A] text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-[#C89B3C] animate-pulse"></span>
            <span>
              {tx(
                'منصة ميثاق الرقمية الأسرية - نظام تشغيل الموديلات والتطبيقات الموحد',
                'Mithaq Digital Family Platform — Unified Web & Mobile Experience'
              )}
            </span>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center gap-1 bg-black/20 p-0.5 rounded-lg border border-white/10 overflow-x-auto">
            <button
              onClick={() => handleSelectView('landing')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                effectiveView === 'landing' ? 'bg-[#C89B3C] text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{tx('الموقع التعريفي', 'Landing')}</span>
            </button>

            <button
              onClick={() => handleSelectView('app')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                effectiveView === 'app' ? 'bg-[#C89B3C] text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{tx('تطبيق الويب', 'Web App')}</span>
            </button>

            <button
              onClick={() => handleSelectView('mobile')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                effectiveView === 'mobile' ? 'bg-[#C89B3C] text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{tx('تطبيق الجوال (iOS/Android)', 'Mobile (iOS/Android)')}</span>
            </button>

            {(user.role === 'consultant' || user.role === 'admin') && (
              <button
                onClick={() => handleSelectView('consultant-panel')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                  effectiveView === 'consultant-panel' ? 'bg-[#C89B3C] text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{tx('بوابة الاستشاري', 'Consultant')}</span>
              </button>
            )}

            {user.role === 'admin' && (
              <>
                <button
                  onClick={() => {
                    handleSelectView('app');
                    handleSelectTab('monetization');
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                    effectiveView === 'app' && activeTab === 'monetization'
                      ? 'bg-[#C89B3C] text-slate-900 shadow-sm'
                      : 'bg-white/10 text-amber-200 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>{tx('الأرباح والحساب البنكي', 'Revenue & Bank')}</span>
                </button>
                <button
                  onClick={() => handleSelectView('admin-panel')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                    effectiveView === 'admin-panel' ? 'bg-[#C89B3C] text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{tx('لوحة الإدارة', 'Admin')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Primary Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { handleSelectView('app'); handleSelectTab('counseling'); }}>
          <div className="w-11 h-11 rounded-2xl bg-[#0F5C5A] text-white flex items-center justify-center shadow-md border border-[#C89B3C]/30 relative overflow-hidden group">
            <span className="font-bold text-2xl tracking-tighter text-[#C89B3C]">{isAr ? 'م' : 'M'}</span>
            <div className="absolute inset-0 bg-gradient-to-tr from-[#C89B3C]/20 to-transparent opacity-0 group-hover:opacity-100 transition"></div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-[#0F5C5A] dark:text-white tracking-wide">
                {tx('ميثاق', 'Mithaq')}
              </span>
              <span className="text-[10px] bg-[#C89B3C]/20 text-[#0F5C5A] dark:text-[#C89B3C] font-semibold px-2 py-0.5 rounded-full border border-[#C89B3C]/30">
                {isAr ? 'Mithaq' : 'ميثاق'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {tx('حيث يبدأ التفاهم.', 'Where understanding begins.')}
            </p>
          </div>
        </div>

        {/* Navigation Tabs (Desktop Web App Mode) */}
        {effectiveView === 'app' && (
          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto py-1">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0F5C5A] text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-[#0F5C5A]/10'
                  }`}
                >
                  <Icon className="w-4 h-4 opacity-90" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right Actions & Utilities */}
        <div className="flex items-center gap-2">
          {/* Smart Advisor Floating CTA Button */}
          <button
            onClick={() => onOpenAnisModal?.()}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0F5C5A] to-[#157A77] text-white text-xs font-bold shadow-md hover:shadow-lg transition transform hover:-translate-y-0.5 border border-[#C89B3C]/40 group"
          >
            <img
              src={MITHAQ_LOGO_SRC}
              alt={tx('مستشارك الذكي', 'Smart Advisor')}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover ring-1 ring-[#C89B3C]"
            />
            <span>{tx('تحدث مع مستشارك الذكي', 'Chat with Smart Advisor')}</span>
            <Sparkles className="w-3.5 h-3.5 text-[#C89B3C] group-hover:rotate-12 transition" />
          </button>

          {/* Pan-Arab Currency Selector */}
          <select
            aria-label={tx('اختر العملة', 'Select Currency')}
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            className="px-2 py-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-[#0F5C5A] dark:text-[#C89B3C] hover:bg-slate-200 dark:hover:bg-slate-700 transition text-xs font-black focus:outline-none cursor-pointer"
            title={tx('عملة العرض (مصر، السعودية، الإمارات، الكويت، قطر، الأردن، دولار)', 'Display Currency')}
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-white dark:bg-[#0B1A19] text-slate-900 dark:text-white">
                {isAr ? c.labelAr : c.labelEn}
              </option>
            ))}
          </select>

          {/* Language Switcher (AR / EN) */}
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-[#0F5C5A] dark:text-[#C89B3C] hover:bg-slate-200 dark:hover:bg-slate-700 transition text-xs font-black"
            title={tx('التبديل إلى الإنجليزية', 'Switch to Arabic')}
          >
            <Languages className="w-4 h-4" />
            <span>{isAr ? 'EN' : 'عربي'}</span>
          </button>

          {/* PWA Install Button (Android / Desktop Chrome / iOS) */}
          <PWAInstallButton variant="navbar" />

          {/* Mobile Access QR Button */}
          <button
            onClick={() => onOpenMobileModal?.()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition text-xs font-bold"
            title={tx('الفتح عبر الجوال', 'Open on Mobile')}
          >
            <Smartphone className="w-4 h-4 text-[#0F5C5A] dark:text-[#C89B3C]" />
            <span className="hidden xl:inline">{tx('الفتح عبر الجوال', 'Open on Mobile')}</span>
          </button>

          {/* Dark Mode Toggle */}
          <button
            onClick={() => onToggleDarkMode?.()}
            className="p-2.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            title={tx('تبديل المظهر', 'Toggle Theme')}
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#C89B3C]" /> : <Moon className="w-4 h-4 text-[#0F5C5A]" />}
          </button>

          {/* Notifications Trigger */}
          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="p-2.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
            </button>

            {/* Notifications Dropdown */}
            {notificationsOpen && (
              <div className={`absolute ${isAr ? 'left-0' : 'right-0'} mt-2 w-80 bg-white dark:bg-[#122625] rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-4 z-50 animate-in fade-in slide-in-from-top-2`}>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
                    {tx('التنبيهات الإشعارية', 'Notifications')}
                  </h4>
                  <span className="text-[10px] bg-[#0F5C5A]/10 text-[#0F5C5A] font-semibold px-2 py-0.5 rounded-full">
                    {tx('2 جديد', '2 New')}
                  </span>
                </div>
                <div className="space-y-3 py-3 max-h-64 overflow-y-auto">
                  <div className="p-2.5 rounded-xl bg-[#0F5C5A]/5 dark:bg-white/5 border border-[#0F5C5A]/10 text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {tx('موعد استشارة قادم', 'Upcoming Consultation')}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                      {tx(
                        'جلسة استشارية مع مستشارك الذكي العاطفي غداً الساعة 07:00 م.',
                        'Consultation session with your Smart Emotional Advisor tomorrow at 07:00 PM.'
                      )}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">{tx('منذ ساعة', '1 hour ago')}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {tx('نصيحة مستشارك الذكي اليومية', 'Daily Smart Advisor Tip')}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                      {tx(
                        'تم إضافة تحدي الحوار الأسري الجديد في قسم الأهداف.',
                        'New family dialogue challenge added in the Goals section.'
                      )}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">{tx('منذ 4 ساعات', '4 hours ago')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Auth / User Profile Controls */}
          {user.isAuthenticated ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenProfile}
                className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-[#0F5C5A]/10 dark:bg-white/10 hover:bg-[#0F5C5A]/20 transition border border-[#0F5C5A]/20"
              >
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-7 h-7 rounded-lg object-cover ring-1 ring-[#C89B3C]"
                />
                <span className="hidden md:inline font-bold text-xs text-[#0F5C5A] dark:text-white">{user.name}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  user.role === 'admin'
                    ? 'bg-amber-400 text-slate-950'
                    : user.subscription === 'vip'
                      ? 'bg-[#C89B3C] text-slate-950'
                      : user.subscription === 'plus'
                        ? 'bg-[#0F5C5A] text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}>
                  {user.role === 'admin' ? tx('مدير', 'Admin') : getTierShortBadge(user.subscription, lang)}
                </span>
              </button>

              <button
                onClick={() => onLogout?.()}
                className="p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-rose-600 transition"
                title={tx('تسجيل الخروج', 'Sign Out')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onOpenAuth?.()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C89B3C] hover:bg-[#b88d32] text-slate-950 font-black text-xs transition shadow-sm"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{tx('دخول / حساب', 'Sign In')}</span>
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Menu Drawer */}
      {mobileMenuOpen && effectiveView === 'app' && (
        <div className="lg:hidden bg-white dark:bg-[#0B1A19] border-b border-slate-200 dark:border-slate-800 px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    handleSelectTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                    isActive
                      ? 'bg-[#0F5C5A] text-white'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#C89B3C]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              onOpenAnisModal?.();
              setMobileMenuOpen(false);
            }}
            className="w-full mt-3 p-3 rounded-xl bg-gradient-to-r from-[#0F5C5A] to-[#157A77] text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#C89B3C]" />
            <span>{tx('مستشارك الأسري الذكي', 'Smart Family Advisor')}</span>
          </button>

          <PWAInstallButton variant="drawer" onInstalled={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </header>
  );
};
