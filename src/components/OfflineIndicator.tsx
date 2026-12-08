import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { isAr, tx } = useLanguage();

  if (isOnline) return null;

  return (
    <div className={`fixed bottom-4 ${isAr ? 'right-4' : 'left-4'} z-50 flex items-center gap-2 rounded-2xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xl border border-amber-400/50`}>
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{tx('وضع عدم الاتصال — يتم عرض البيانات المحفوظة مؤقتاً', 'Offline mode — showing cached data')}</span>
    </div>
  );
};
