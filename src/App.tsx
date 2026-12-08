import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { EmergencyModal } from './components/EmergencyModal';
import { UserProfileModal } from './components/UserProfileModal';
import { MobileAccessModal } from './components/MobileAccessModal';
import { AuthModal } from './components/AuthModal';
import { INITIAL_USER } from './data/mockData';
import { User, ActiveTab } from './types';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { MITHAQ_LOGO_SRC } from './components/BrandLogo';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useLanguage } from './contexts/LanguageContext';
import { clearAuthToken, apiFetch } from './utils/authToken';

const CompanionJourney = lazy(() =>
  import('./components/CompanionJourney').then(m => ({ default: m.CompanionJourney }))
);
const CounselingModule = lazy(() =>
  import('./components/CounselingModule').then(m => ({ default: m.CounselingModule }))
);
const AIAssistantView = lazy(() =>
  import('./components/AIAssistantView').then(m => ({ default: m.AIAssistantView }))
);
const FamilyDashboard = lazy(() =>
  import('./components/FamilyDashboard').then(m => ({ default: m.FamilyDashboard }))
);
const RelationshipAnalysis = lazy(() =>
  import('./components/RelationshipAnalysis').then(m => ({ default: m.RelationshipAnalysis }))
);
const CouplesMode = lazy(() =>
  import('./components/CouplesMode').then(m => ({ default: m.CouplesMode }))
);
const ChildProfileModule = lazy(() =>
  import('./components/ChildProfileModule').then(m => ({ default: m.ChildProfileModule }))
);
const FamilyTimeline = lazy(() =>
  import('./components/FamilyTimeline').then(m => ({ default: m.FamilyTimeline }))
);
const MentalHealthModule = lazy(() =>
  import('./components/MentalHealthModule').then(m => ({ default: m.MentalHealthModule }))
);
const FamilyTestsModule = lazy(() =>
  import('./components/FamilyTestsModule').then(m => ({ default: m.FamilyTestsModule }))
);
const ParentingModule = lazy(() =>
  import('./components/ParentingModule').then(m => ({ default: m.ParentingModule }))
);
const MarriageModule = lazy(() =>
  import('./components/MarriageModule').then(m => ({ default: m.MarriageModule }))
);
const ArticlesCMS = lazy(() =>
  import('./components/ArticlesCMS').then(m => ({ default: m.ArticlesCMS }))
);
const AcademyModule = lazy(() =>
  import('./components/AcademyModule').then(m => ({ default: m.AcademyModule }))
);
const CommunityModule = lazy(() =>
  import('./components/CommunityModule').then(m => ({ default: m.CommunityModule }))
);
const GoalsTrackerModule = lazy(() =>
  import('./components/GoalsTrackerModule').then(m => ({ default: m.GoalsTrackerModule }))
);
const AudioLibraryModule = lazy(() =>
  import('./components/AudioLibraryModule').then(m => ({ default: m.AudioLibraryModule }))
);
const MonetizationModule = lazy(() =>
  import('./components/MonetizationModule').then(m => ({ default: m.MonetizationModule }))
);
const ConsultantPanel = lazy(() =>
  import('./components/ConsultantPanel').then(m => ({ default: m.ConsultantPanel }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard }))
);
const LandingPage = lazy(() =>
  import('./components/LandingPage').then(m => ({ default: m.LandingPage }))
);
const MobileDeviceFrame = lazy(() =>
  import('./components/MobileDeviceFrame').then(m => ({ default: m.MobileDeviceFrame }))
);

const ModuleFallback = () => {
  const { tx } = useLanguage();
  return (
    <div className="p-8 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-slate-500">
      {tx('جاري تحميل الوحدة...', 'Loading module...')}
    </div>
  );
};

export function App() {
  const { tx, isAr, toggleLang } = useLanguage();
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USER);
  const [activeTab, setActiveTab] = useState<ActiveTab>('companion-journey');
  const [activeSystem, setActiveSystem] = useState<'web' | 'ios' | 'android' | 'landing' | 'consultant-panel' | 'admin'>('web');
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Modals State
  const [isAnisFloatingOpen, setIsAnisFloatingOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState<boolean>(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [paymentToast, setPaymentToast] = useState<string | null>(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Restore session from server SQLite & check payment verification callback
  useEffect(() => {
    const restoreSessionAndVerify = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            setCurrentUser(prev => ({ ...prev, ...data.user, isAuthenticated: true }));
          } else {
            clearAuthToken();
          }
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('payment_verify') === '1' && params.get('paymentId')) {
          const verifyRes = await apiFetch(`/api/payments/verify?${params.toString()}`);
          if (verifyRes.ok) {
            const vData = await verifyRes.json();
            if (vData.verified && vData.user) {
              setCurrentUser(prev => ({ ...prev, ...vData.user, isAuthenticated: true }));
              setPaymentToast(
                tx(
                  `تم تأكيد الدفع وإصدار الفاتورة (${vData.invoice?.invoice_number || ''}) وتفعيل المزايا بنجاح!`,
                  `Payment confirmed, invoice (${vData.invoice?.invoice_number || ''}) issued, and plan activated!`
                )
              );
              setTimeout(() => setPaymentToast(null), 6000);
            }
          }
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch {
        // ignore network errors on mount
      }
    };
    restoreSessionAndVerify();
  }, []);

  const handleAuthSuccess = (authUser: Partial<User>) => {
    setCurrentUser(prev => ({
      ...prev,
      ...authUser,
      isAuthenticated: true
    }));
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAuthToken();
    setCurrentUser(INITIAL_USER);
    if (activeSystem === 'admin' || activeSystem === 'consultant-panel') {
      setActiveSystem('web');
    }
  };

  const goToPricing = () => {
    setActiveSystem('web');
    setActiveTab('monetization');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'companion-journey':
        return (
          <CompanionJourney
            user={currentUser}
            onNavigateToConsultants={() => setActiveTab('counseling')}
            onOpenEmergency={() => setIsEmergencyOpen(true)}
            onNavigateToDashboard={() => setActiveTab('family-dashboard')}
          />
        );
      case 'family-dashboard':
        return (
          <FamilyDashboard
            user={currentUser}
            onNavigateToTab={(tab) => setActiveTab(tab as ActiveTab)}
            onOpenEmergency={() => setIsEmergencyOpen(true)}
          />
        );
      case 'relationship-analysis':
        return <RelationshipAnalysis user={currentUser} onUpgradeClick={goToPricing} />;
      case 'couples-mode':
        return <CouplesMode user={currentUser} onUpgradeClick={goToPricing} />;
      case 'child-profile':
        return <ChildProfileModule user={currentUser} onUpgradeClick={goToPricing} />;
      case 'family-timeline':
        return <FamilyTimeline user={currentUser} onRequireAuth={() => setIsAuthOpen(true)} />;
      case 'counseling':
        return <CounselingModule user={currentUser} onRequireAuth={() => setIsAuthOpen(true)} />;
      case 'ai-assistant':
        return (
          <AIAssistantView
            user={currentUser}
            onUpgradeClick={goToPricing}
            onUpdateUser={(updated) => setCurrentUser(updated)}
          />
        );
      case 'mental-health':
        return <MentalHealthModule />;
      case 'tests':
        return <FamilyTestsModule user={currentUser} />;
      case 'parenting':
        return <ParentingModule />;
      case 'marriage':
        return <MarriageModule />;
      case 'articles':
        return <ArticlesCMS />;
      case 'academy':
        return <AcademyModule user={currentUser} onUpgradeClick={goToPricing} />;
      case 'community':
        return <CommunityModule user={currentUser} />;
      case 'goals':
        return <GoalsTrackerModule user={currentUser} />;
      case 'audio-library':
        return <AudioLibraryModule />;
      case 'monetization':
        return (
          <MonetizationModule
            user={currentUser}
            onUpdateUser={(updated) => setCurrentUser(updated)}
            onRequireAuth={() => setIsAuthOpen(true)}
          />
        );
      default:
        return (
          <CompanionJourney
            user={currentUser}
            onNavigateToConsultants={() => setActiveTab('counseling')}
            onOpenEmergency={() => setIsEmergencyOpen(true)}
            onNavigateToDashboard={() => setActiveTab('family-dashboard')}
          />
        );
    }
  };

  if (activeSystem === 'landing') {
    return (
      <div className="min-h-screen bg-[#F8F7F3] dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300 p-4 sm:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex justify-between items-center bg-white dark:bg-[#122625] p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A] text-[#C89B3C] font-black text-2xl flex items-center justify-center shadow-md">
                {isAr ? 'م' : 'M'}
              </div>
              <span className="font-black text-lg text-slate-900 dark:text-white">{tx('ميثاق', 'Mithaq')}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-extrabold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                {isAr ? 'EN' : 'عربي'}
              </button>
              <button
                onClick={() => setActiveSystem('web')}
                className="px-5 py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-xs hover:bg-[#157A77] transition"
              >
                {tx('دخول المنصة التطبيقية', 'Enter Web Platform')}
              </button>
            </div>
          </div>

          <Suspense fallback={<ModuleFallback />}>
            <LandingPage onStartApp={() => setActiveSystem('web')} />
          </Suspense>
          <Footer />
        </div>
      </div>
    );
  }

  // Protected Consultant Panel
  if (activeSystem === 'consultant-panel') {
    const canViewConsultant = currentUser.role === 'consultant' || currentUser.role === 'admin';
    return (
      <div className="min-h-screen bg-[#F8F7F3] dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300 p-4 sm:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-[#122625] p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="font-extrabold text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
              {tx('بوابة المستشارين والخبراء - ميثاق', 'Mithaq Consultants Portal')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
              >
                {isAr ? 'EN' : 'عربي'}
              </button>
              <button
                onClick={() => setActiveSystem('web')}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {tx('العودة لمنصة المستفيدين', 'Back to Platform')}
              </button>
            </div>
          </div>
          {canViewConsultant ? (
            <Suspense fallback={<ModuleFallback />}>
              <ConsultantPanel />
            </Suspense>
          ) : (
            <div className="p-8 rounded-3xl bg-white dark:bg-[#122625] border border-rose-300 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
              <h3 className="font-black text-lg">
                {tx('الوصول مخصص للمستشارين المعتمدين فقط', 'Access restricted to verified consultants only')}
              </h3>
              <button onClick={() => setIsAuthOpen(true)} className="px-5 py-2.5 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold">
                {tx('تسجيل الدخول بحساب مستشار', 'Sign in as Consultant')}
              </button>
            </div>
          )}
          <Footer />
        </div>
        <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  // Protected Admin Dashboard (Strict RBAC Separation)
  if (activeSystem === 'admin') {
    return (
      <div className="min-h-screen bg-[#F8F7F3] dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300 p-4 sm:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-[#122625] p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="font-extrabold text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
              {tx('لوحة تحكم الإدارة التنفيذية SaaS', 'Mithaq Executive Admin Dashboard')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
              >
                {isAr ? 'EN' : 'عربي'}
              </button>
              <button
                onClick={() => {
                  setActiveSystem('web');
                  setActiveTab('monetization');
                }}
                className="px-4 py-2 rounded-xl bg-[#C89B3C] text-slate-950 text-xs font-black"
              >
                {tx('الأرباح والحساب البنكي', 'Revenue & Bank')}
              </button>
              <button
                onClick={() => setActiveSystem('web')}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {tx('العودة للمنصة الرئيسية', 'Back to Main Platform')}
              </button>
            </div>
          </div>
          {currentUser.role === 'admin' ? (
            <Suspense fallback={<ModuleFallback />}>
              <AdminDashboard
                onOpenRevenueCenter={() => {
                  setActiveSystem('web');
                  setActiveTab('monetization');
                }}
              />
            </Suspense>
          ) : (
            <div className="p-8 rounded-3xl bg-white dark:bg-[#122625] border border-rose-300 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
              <h3 className="font-black text-lg">
                {tx('غير مصرح بالوصول — لوحة الإدارة مخصصة لمدير المنصة فقط', 'Unauthorized — Admin dashboard is restricted to platform administrators')}
              </h3>
              <button onClick={() => setIsAuthOpen(true)} className="px-5 py-2.5 rounded-xl bg-[#0F5C5A] text-white text-xs font-bold">
                {tx('تسجيل الدخول بحساب الإدارة', 'Sign in as Administrator')}
              </button>
            </div>
          )}
          <Footer />
        </div>
        <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  if (activeSystem === 'ios' || activeSystem === 'android') {
    return (
      <Suspense fallback={<ModuleFallback />}>
        <MobileDeviceFrame deviceType={activeSystem} onCloseMobileView={() => setActiveSystem('web')}>
          <div className="space-y-4">
            <Navbar
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onSelectTab={(tab) => setActiveTab(tab as ActiveTab)}
              activeSystem={activeSystem}
              setActiveSystem={setActiveSystem}
              user={currentUser}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode(!darkMode)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onOpenAnisModal={() => setIsAnisFloatingOpen(true)}
              onOpenAuth={() => setIsAuthOpen(true)}
              onLogout={handleLogout}
            />
            <Suspense fallback={<ModuleFallback />}>
              {renderContent()}
            </Suspense>
          </div>
          <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onAuthSuccess={handleAuthSuccess} />
        </MobileDeviceFrame>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F3] dark:bg-[#0B1A19] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectTab={(tab) => setActiveTab(tab as ActiveTab)}
          activeSystem={activeSystem}
          setActiveSystem={setActiveSystem}
          user={currentUser}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenAnisModal={() => setIsAnisFloatingOpen(true)}
          onOpenMobileModal={() => setIsMobileModalOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={handleLogout}
        />

        {paymentToast && (
          <div className="p-4 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-950 font-bold text-xs flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{paymentToast}</span>
          </div>
        )}

        <main className="space-y-8">
          <Suspense fallback={<ModuleFallback />}>
            {renderContent()}
          </Suspense>
        </main>

        <Footer />
      </div>

      {/* Floating Smart Advisor AI Launcher Button */}
      <div className={`fixed bottom-6 ${isAr ? 'left-6' : 'right-6'} z-40`}>
        <button
          onClick={() => setIsAnisFloatingOpen(true)}
          className="p-4 rounded-full bg-[#0F5C5A] text-white shadow-2xl hover:bg-[#157A77] hover:scale-105 transition flex items-center gap-2 ring-4 ring-[#C89B3C]/30 group"
          title={tx('افتح مستشارك الأسري الذكي', 'Open Your Smart Family Advisor')}
        >
          <img
            src={MITHAQ_LOGO_SRC}
            alt={tx('مستشارك الذكي', 'Smart Advisor')}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover ring-1 ring-[#C89B3C]"
          />
          <span className="font-extrabold text-xs hidden sm:inline text-emerald-100">
            {tx('اسأل مستشارك الذكي', 'Ask Smart Advisor')}
          </span>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
        </button>
      </div>

      {isAnisFloatingOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl relative">
            <Suspense fallback={<ModuleFallback />}>
              <AIAssistantView
                user={currentUser}
                onClose={() => setIsAnisFloatingOpen(false)}
                isModal={true}
                onUpgradeClick={goToPricing}
                onUpdateUser={(updated) => setCurrentUser(updated)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {isProfileOpen && (
        <UserProfileModal
          user={currentUser}
          onClose={() => setIsProfileOpen(false)}
          onUpdateUser={(updated) => setCurrentUser(updated)}
          onAccountDeleted={handleLogout}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />
      )}

      {isEmergencyOpen && (
        <EmergencyModal
          onClose={() => setIsEmergencyOpen(false)}
          onBookEmergencyConsultant={() => {
            setIsEmergencyOpen(false);
            setActiveTab('counseling');
          }}
        />
      )}

      <MobileAccessModal
        isOpen={isMobileModalOpen}
        onClose={() => setIsMobileModalOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <OfflineIndicator />
    </div>
  );
}

export default App;
