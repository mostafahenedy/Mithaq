import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Plus,
  Trash2,
  TrendingUp,
  Printer,
  Filter,
  Lock,
  Sparkles,
  FileBarChart
} from 'lucide-react';
import { MOCK_FAMILY_TIMELINE } from '../data/platformCatalog';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { formatApiError, apiFetch } from '../utils/authToken';

interface FamilyEventRow {
  id: string;
  title: string;
  event_date: string;
  category: string;
  parties: string;
  tension_level: number;
  status: 'open' | 'following' | 'resolved';
  description: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}

interface TimelineReport {
  total: number;
  resolvedCount: number;
  followingCount: number;
  openCount: number;
  resolutionRate: number;
  avgTension: number;
  recurringCategory: string | null;
  categoryBreakdown: Array<{ category: string; count: number; resolved: number }>;
}

interface FamilyTimelineProps {
  user?: User;
  onRequireAuth?: () => void;
}

const CATEGORIES = ['زوجي', 'تربوي', 'مالي', 'تواصل', 'نفسي'] as const;
const PARTIES_OPTIONS = ['الزوجان', 'الأبناء', 'الوالدان', 'الأسرة كلها'] as const;

export function FamilyTimeline({ user, onRequireAuth }: FamilyTimelineProps) {
  const { lang, tx } = useLanguage();
  const isAuthenticated = Boolean(user?.isAuthenticated);
  const [events, setEvents] = useState<FamilyEventRow[]>([]);
  const [report, setReport] = useState<TimelineReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<string>('تواصل');
  const [parties, setParties] = useState<string>('الزوجان');
  const [tensionLevel, setTensionLevel] = useState<number>(3);
  const [status, setStatus] = useState<'open' | 'following' | 'resolved'>('open');
  const [description, setDescription] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<'open' | 'following' | 'resolved'>('following');
  const [editNotes, setEditNotes] = useState('');

  const categoryLabels: Record<string, string> = {
    'زوجي': tx('زوجي', 'Marital'),
    'تربوي': tx('تربوي', 'Parenting'),
    'مالي': tx('مالي', 'Financial'),
    'تواصل': tx('تواصل', 'Communication'),
    'نفسي': tx('نفسي', 'Emotional')
  };

  const partyLabels: Record<string, string> = {
    'الزوجان': tx('الزوجان', 'Spouses'),
    'الأبناء': tx('الأبناء', 'Children'),
    'الوالدان': tx('الوالدان', 'Parents'),
    'الأسرة كلها': tx('الأسرة كلها', 'Whole Family')
  };

  const fetchTimeline = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/family-timeline');
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
        setReport(data.report || null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [isAuthenticated, user?.id]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError(tx('يرجى إدخال عنوان الموقف وتفاصيله', 'Please enter event title and description'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch('/api/family-timeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          eventDate,
          category,
          parties,
          tensionLevel,
          status,
          description,
          resolutionNotes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(formatApiError(data, tx('تعذر حفظ الموقف', 'Could not save event'), lang));
        return;
      }
      setTitle('');
      setDescription('');
      setResolutionNotes('');
      setTensionLevel(3);
      setStatus('open');
      setShowAddForm(false);
      await fetchTimeline();
    } catch {
      setError(tx('حدث خطأ أثناء الحفظ', 'Save error'));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEvent = async (id: string) => {
    try {
      const res = await apiFetch(`/api/family-timeline/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: editStatus, resolutionNotes: editNotes })
      });
      if (res.ok) {
        setEditingId(null);
        await fetchTimeline();
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      const res = await apiFetch(`/api/family-timeline/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchTimeline();
      }
    } catch {
      // ignore
    }
  };

  const statusMeta: Record<'open' | 'following' | 'resolved', { label: string; cls: string }> = {
    open: { label: tx('مفتوح للمعالجة', 'Open'), cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300' },
    following: { label: tx('قيد المتابعة', 'In Progress'), cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
    resolved: { label: tx('تم الحل والتفاهم', 'Resolved'), cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' }
  };

  const filteredEvents = events.filter((ev) => {
    const okCat = filterCategory === 'all' || ev.category === filterCategory;
    const okStatus = filterStatus === 'all' || ev.status === filterStatus;
    return okCat && okStatus;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0F5C5A] to-[#157A77] text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-6 h-6 text-[#C89B3C]" />
            <h1 className="text-xl sm:text-2xl font-black">
              {tx('سجل الأسرة التفاعلي وتقرير تطور العلاقات', 'Interactive Family Timeline & Progress Report')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed max-w-2xl">
            {tx(
              'وثّق المواقف الأسرية وتاريخها وأطرافها ومستوى التوتر، وتابع تحولها بمرور الوقت في قاعدة بيانات حسابك مع استخراج تقرير التحسن والأنماط المتكررة.',
              'Log family events, tension levels, and resolutions over time, and generate progress insights automatically from your account database.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-4 py-2.5 rounded-2xl bg-[#C89B3C] text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md hover:bg-[#b58a32] transition"
              >
                <Plus className="w-4 h-4" />
                <span>{tx('توثيق موقف جديد', 'Log New Event')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">{tx('تصدير التقرير', 'Export Report')}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-4 py-2.5 rounded-2xl bg-[#C89B3C] text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md"
            >
              <Lock className="w-4 h-4" />
              <span>{tx('سجل الدخول لحفظ سجل أسرتك', 'Sign In to Save Timeline')}</span>
            </button>
          )}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <h3 className="font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#C89B3C]" />
              <span>{tx('معاينة توضيحية لسجل الأسرة', 'Interactive Family Timeline Preview')}</span>
            </h3>
            <p className="text-amber-800 dark:text-amber-300">
              {tx(
                'لتوثيق مواقف أسرتك الفعلية وحفظها في قاعدة البيانات واستخراج تقرير التحسن والأنماط المتكررة، يرجى تسجيل الدخول بحسابك.',
                'Sign in to log your real family milestones, save them securely, and track resolution trends.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-5 py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-black text-xs shrink-0"
          >
            {tx('تسجيل الدخول الآن', 'Sign In Now')}
          </button>
        </div>
      )}

      {isAuthenticated && report && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-black text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <FileBarChart className="w-5 h-5 text-[#0F5C5A] dark:text-[#C89B3C]" />
              <span>{tx('تقرير التحسن والأنماط المتكررة', 'Progress & Pattern Analytics')}</span>
            </h2>
            <span className="text-[11px] font-bold text-slate-400">SQLite Live Analytics</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 block">{tx('إجمالي المواقف الموثقة', 'Total Logged Events')}</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">{report.total}</span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">{tx('نسبة الحل والتفاهم', 'Resolution Rate')}</span>
              <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300 font-mono">{report.resolutionRate}%</span>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 block">{tx('متوسط حدة التوتر', 'Avg Tension Level')}</span>
              <span className="text-2xl font-black text-amber-800 dark:text-amber-300 font-mono">{report.avgTension} / 5</span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 block">{tx('أكثر محور متكرر', 'Top Recurring Theme')}</span>
              <span className="text-lg font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                {report.recurringCategory ? (categoryLabels[report.recurringCategory] || report.recurringCategory) : tx('لا يوجد بعد', 'None yet')}
              </span>
            </div>
          </div>

          {report.categoryBreakdown.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {report.categoryBreakdown.map((c) => (
                <span key={c.category} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {categoryLabels[c.category] || c.category}: {c.count} ({tx(`تم حل ${c.resolved}`, `${c.resolved} resolved`)})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {isAuthenticated && showAddForm && (
        <form
          onSubmit={handleCreateEvent}
          className="p-6 rounded-3xl bg-white dark:bg-[#122625] border-2 border-[#0F5C5A] shadow-lg space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-black text-sm text-[#0F5C5A] dark:text-[#C89B3C]">
              {tx('توثيق موقف أو تطور أسري جديد', 'Log New Family Situation')}
            </h3>
            <button type="button" onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600 font-bold">
              {tx('إغلاق', 'Close')}
            </button>
          </div>

          {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 font-bold">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold block mb-1">{tx('عنوان الموقف *', 'Event Title *')}</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tx('مثال: خلاف حول تنظيم مصروفات الشهر أو وقت الشاشات', 'e.g., Monthly budget talk or screen-time schedule')}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">{tx('تاريخ الموقف', 'Date')}</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">{tx('تصنيف الحدث', 'Category')}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabels[c]}</option>)}
              </select>
            </div>

            <div>
              <label className="font-bold block mb-1">{tx('الأطراف المشاركة', 'Parties Involved')}</label>
              <select
                value={parties}
                onChange={(e) => setParties(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
              >
                {PARTIES_OPTIONS.map((p) => <option key={p} value={p}>{partyLabels[p]}</option>)}
              </select>
            </div>

            <div>
              <label className="font-bold block mb-1">{tx(`مستوى التوتر (${tensionLevel} / 5)`, `Tension Level (${tensionLevel} / 5)`)}</label>
              <input
                type="range"
                min={1}
                max={5}
                value={tensionLevel}
                onChange={(e) => setTensionLevel(Number(e.target.value))}
                className="w-full accent-[#0F5C5A]"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">{tx('الحالة الحالية', 'Status')}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
              >
                <option value="open">{tx('مفتوح للمعالجة', 'Open')}</option>
                <option value="following">{tx('قيد المتابعة', 'In Progress')}</option>
                <option value="resolved">{tx('تم الحل والتفاهم', 'Resolved')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold block mb-1">{tx('تفاصيل الموقف وسياقه *', 'Context & Details *')}</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tx('اكتب ما حدث بموضوعية، ما أثار الخلاف، وما المشاعر التي ظهرت...', 'Describe objectively what happened and feelings noticed...')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>

          <div>
            <label className="font-bold block mb-1">{tx('الخطوة المتفق عليها أو ملخص الحل (اختياري)', 'Agreed Step / Resolution Note (Optional)')}</label>
            <input
              type="text"
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder={tx('مثال: اتفقنا على مراجعة الميزانية كل أول شهر بهدوء...', 'e.g., Agreed on a calm monthly budget review...')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowAddForm(false)} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">
              {tx('إلغاء', 'Cancel')}
            </button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-[#0F5C5A] text-white font-black hover:bg-[#157A77] disabled:opacity-50">
              {saving ? tx('جاري الحفظ...', 'Saving...') : tx('حفظ في سجل الأسرة', 'Save Event')}
            </button>
          </div>
        </form>
      )}

      {isAuthenticated && events.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#122625] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
          <Filter className="w-4 h-4 text-[#C89B3C]" />
          <span className="font-bold text-slate-500">{tx('تصفية:', 'Filter:')}</span>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
          >
            <option value="all">{tx('كل التصنيفات', 'All Categories')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabels[c]}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold"
          >
            <option value="all">{tx('كل الحالات', 'All Statuses')}</option>
            <option value="open">{tx('مفتوح', 'Open')}</option>
            <option value="following">{tx('قيد المتابعة', 'In Progress')}</option>
            <option value="resolved">{tx('تم الحل', 'Resolved')}</option>
          </select>
        </div>
      )}

      <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm relative">
        {isAuthenticated ? (
          loading ? (
            <p className="text-center text-xs font-bold text-slate-500 py-8">
              {tx('جاري تحميل سجل الأسرة من قاعدة البيانات...', 'Loading family timeline from database...')}
            </p>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <TrendingUp className="w-10 h-10 text-[#C89B3C] mx-auto" />
              <h3 className="font-black text-sm text-slate-900 dark:text-white">
                {tx('لا توجد مواقف مسجلة بعد في هذا النطاق', 'No events logged yet')}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {tx('ابدأ بتوثيق أول موقف أو إنجاز أسري لتتبع تطور التواصل داخل أسرتك بمرور الوقت.', 'Start logging your first event or family win to track progress over time.')}
              </p>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="px-5 py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-black text-xs"
              >
                {tx('+ إضافة أول موقف الآن', '+ Add First Event')}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredEvents.map((ev, idx) => {
                const meta = statusMeta[ev.status] || statusMeta.open;
                const isEditing = editingId === ev.id;

                return (
                  <div key={ev.id} className="flex flex-col sm:flex-row gap-4 items-start">
                    <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A] text-[#C89B3C] font-black text-sm flex items-center justify-center shrink-0 shadow-md">
                      {idx + 1}
                    </div>

                    <div className="flex-1 w-full p-5 rounded-2xl bg-[#F8F7F3] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                        <div>
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white block">{ev.title}</span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {ev.event_date} • {tx('التصنيف:', 'Category:')} {categoryLabels[ev.category] || ev.category} • {tx('الأطراف:', 'Parties:')} {partyLabels[ev.parties] || ev.parties} • {tx('التوتر:', 'Tension:')} {ev.tension_level}/5
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${meta.cls}`}>
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(isEditing ? null : ev.id);
                              setEditStatus(ev.status);
                              setEditNotes(ev.resolution_notes || '');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-[#0F5C5A]"
                          >
                            {isEditing ? tx('إغلاق', 'Close') : tx('تحديث المتابعة', 'Update')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title={tx('حذف السجل', 'Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {ev.description}
                      </p>

                      {ev.resolution_notes && !isEditing && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-black block text-[11px]">{tx('ما تم التوصل إليه / الملاحظات:', 'Resolution & Notes:')}</span>
                            <span>{ev.resolution_notes}</span>
                          </div>
                        </div>
                      )}

                      {isEditing && (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                          <div className="flex flex-wrap gap-2 items-center">
                            <span className="font-bold">{tx('تحديث الحالة:', 'Update Status:')}</span>
                            <select
                              value={editStatus}
                              onChange={(e) => setEditStatus(e.target.value as any)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                            >
                              <option value="open">{tx('مفتوح للمعالجة', 'Open')}</option>
                              <option value="following">{tx('قيد المتابعة', 'In Progress')}</option>
                              <option value="resolved">{tx('تم الحل والتفاهم', 'Resolved')}</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            placeholder={tx('أضف تحديثاً أو نتيجة الحوار...', 'Add resolution notes...')}
                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateEvent(ev.id)}
                            className="px-4 py-1.5 rounded-lg bg-[#0F5C5A] text-white font-bold"
                          >
                            {tx('حفظ التحديث', 'Save Update')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-8 relative z-10">
            {MOCK_FAMILY_TIMELINE.map((event, idx) => (
              <div key={event.id} className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
                <div className="w-10 h-10 rounded-2xl bg-[#0F5C5A] text-[#C89B3C] font-black text-sm flex items-center justify-center shrink-0 shadow-md ring-4 ring-white dark:ring-[#122625]">
                  {idx + 1}
                </div>
                <div className="flex-1 p-5 rounded-2xl bg-[#F8F7F3] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">{event.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {event.statusTag}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">{event.timeAgo} ({event.date})</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {event.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
