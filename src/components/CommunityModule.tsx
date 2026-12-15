import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Heart,
  ShieldCheck,
  UserCheck,
  Plus,
  Send,
  Lock,
  X,
  Flag,
  Pin,
  EyeOff,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  BookOpen
} from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../utils/authToken';

interface ForumReply {
  id: string;
  postId: string;
  authorDisplay: string;
  isAnonymous: boolean;
  isExpert: boolean;
  content: string;
  status: string;
  createdAt: string;
}

interface ForumPost {
  id: string;
  authorDisplay: string;
  isAnonymous: boolean;
  category: string;
  title: string;
  content: string;
  status: 'published' | 'hidden' | 'flagged';
  isPinned: boolean;
  likesCount: number;
  reportCount?: number;
  moderationNote?: string;
  createdAt: string;
  replies: ForumReply[];
}

interface CommunityModuleProps {
  user: User;
}

export const CommunityModule: React.FC<CommunityModuleProps> = ({ user }) => {
  const { isAr, tx } = useLanguage();
  const isModerator = user.role === 'admin';

  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [modFilter, setModFilter] = useState<'all' | 'flagged' | 'hidden'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState('العلاقات الزوجية والعاطفية');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [customAlias, setCustomAlias] = useState('');
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [replyOpenPostId, setReplyOpenPostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyAnon, setReplyAnon] = useState(true);

  const CATEGORIES = [
    'العلاقات الزوجية والعاطفية',
    'تربية الأبناء والمراهقين',
    'الضغوط النفسية والسكينة',
    'شؤون الأسرة والميزانية والأقارب',
    'قواعد وضوابط المنتدى'
  ];

  const FIXED_RULES = [
    tx(
      '1. الخصوصية أولاً: يُسمح بالمشاركة بهوية مجهولة تماماً دون كشف اسمك، ويُمنع منعاً باتاً نشر أرقام الهواتف أو الحسابات الشخصية أو الروابط.',
      '1. Privacy First: You may post completely anonymously; sharing phone numbers, personal handles, or external links is strictly prohibited.'
    ),
    tx(
      '2. الاحترام الكامل: يُمنع التجريح أو السخرية أو التعميم المسيء لأي طرف؛ هدف المنتدى الإصلاح وبناء المودة.',
      '2. Mutual Respect: Insults, mockery, or hostile remarks are strictly prohibited.'
    ),
    tx(
      '3. لا تشخيص طبي ولا فتاوى: التجارب والآراء هنا للدعم الأخوي والتوعية فقط ولا تغني عن الطبيب أو المفتي أو المختص المرخص.',
      '3. No Medical Prescriptions or Legal Rulings: Discussions are supportive only and never replace licensed professionals.'
    ),
    tx(
      '4. التزام التخصص الأسري: تُطرح هنا موضوعات الأسرة، الزواج، التربية، والضغوط الحياتية فقط وتُحذف أي منشورات دعائية.',
      '4. Family Scope Only: Keep discussions focused on family, marriage, parenting, and wellbeing; promotional spam is removed.'
    ),
    tx(
      '5. صلاحية الرقابة والإشراف: تخضع جميع المنشورات والردود لرقابة إدارة ميثاق وتصفية آلية لحذف أي مخالفة أو إخفائها فوراً.',
      '5. Active Moderation: Posts and replies are protected by automated filters and Mithaq admin moderation.'
    )
  ];

  const fetchPosts = async () => {
    try {
      const res = await apiFetch('/api/forum/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [user.id, user.role]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError(null);
    if (!agreedToRules) {
      setPostError(tx('يجب الموافقة على ضوابط وقواعد المنتدى الثابتة أولاً.', 'Please agree to the fixed forum rules first.'));
      return;
    }
    try {
      const res = await apiFetch('/api/forum/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: postTitle,
          content: postContent,
          category: postCategory,
          isAnonymous,
          alias: customAlias,
          agreedToRules
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setPostError(data.error || tx('تعذر نشر المشاركة', 'Could not publish post'));
        return;
      }
      setPostTitle('');
      setPostContent('');
      setCustomAlias('');
      setNewPostOpen(false);
      await fetchPosts();
      showToast(tx('تم نشر مشاركتك في منتدى الأسرة الآمن بنجاح.', 'Your post was published safely.'));
    } catch {
      setPostError(tx('حدث خطأ في الاتصال بالخادم', 'Network error'));
    }
  };

  const handleReplySubmit = async (postId: string) => {
    if (!replyText.trim()) return;
    try {
      const res = await apiFetch(`/api/forum/posts/${postId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyText,
          isAnonymous: replyAnon
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || tx('تعذر إضافة الرد لمخالفة الضوابط.', 'Reply blocked by forum rules.'));
        return;
      }
      setReplyText('');
      setReplyOpenPostId(null);
      await fetchPosts();
    } catch {
      // ignore
    }
  };

  const handleLike = async (postId: string) => {
    try {
      const res = await apiFetch(`/api/forum/posts/${postId}/like`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, likesCount: data.likesCount } : p))
        );
      }
    } catch {
      // ignore
    }
  };

  const handleReport = async (postId: string) => {
    try {
      const res = await apiFetch(`/api/forum/posts/${postId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'بلاغ عضو عن مخالفة قواعد المنتدى' })
      });
      if (res.ok) {
        showToast(tx('تم إرسال البلاغ إلى رقيب المنتدى (الإدارة) للمراجعة الفورية.', 'Report sent to the forum moderator.'));
        if (isModerator) fetchPosts();
      }
    } catch {
      // ignore
    }
  };

  const handleAdminModerate = async (
    postId: string,
    payload: { status?: 'published' | 'hidden'; isPinned?: boolean }
  ) => {
    try {
      const res = await apiFetch(`/api/admin/forum/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        await fetchPosts();
        showToast(tx('تم تطبيق قرار الرقيب على الموضوع بنجاح.', 'Moderation action applied.'));
      }
    } catch {
      // ignore
    }
  };

  const handleAdminDeletePost = async (postId: string) => {
    try {
      const res = await apiFetch(`/api/admin/forum/posts/${postId}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchPosts();
        showToast(tx('تم حذف المشاركة نهائياً بواسطة رقيب المنتدى.', 'Post deleted permanently.'));
      }
    } catch {
      // ignore
    }
  };

  const handleAdminDeleteReply = async (replyId: string) => {
    try {
      const res = await apiFetch(`/api/admin/forum/replies/${replyId}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchPosts();
        showToast(tx('تم حذف التعليق بواسطة الرقيب.', 'Reply removed.'));
      }
    } catch {
      // ignore
    }
  };

  const visiblePosts = posts.filter((p) => {
    const matchCategory = selectedCategory === 'all' || p.category === selectedCategory;
    if (!isModerator) return matchCategory && p.status === 'published';
    if (modFilter === 'flagged') return matchCategory && (p.status === 'flagged' || (p.reportCount || 0) > 0);
    if (modFilter === 'hidden') return matchCategory && p.status === 'hidden';
    return matchCategory;
  });

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0F5C5A] text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] bg-[#C89B3C] text-slate-950 font-black px-3 py-1 rounded-full">
              {tx('منتدى مجتمع الأسرة الآمن • سرية ورقابة كاملة', 'Safe Family Forum • Anonymous Mode & Moderated')}
            </span>
            {isModerator && (
              <span className="text-[11px] bg-emerald-400 text-slate-950 font-black px-3 py-1 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {tx('أنت رقيب المنتدى (صلاحية الإدارة)', 'You are Forum Moderator (Admin)')}
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {tx('منتدى ميثاق للنقاش الأسري والدعم الأخوي', 'Mithaq Safe Family Discussion Forum')}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
            {tx(
              'شارك مشكلتك أو تجربتك دون إظهار اسمك الحقيقي حتى لا تخجل من الحديث في أي أمر يهم أسرتك، تحت رقابة وإشراف إدارة ميثاق وضوابط ثابتة تحفظ الاحترام والخصوصية.',
              'Share freely with full anonymity so no one feels shy seeking family advice, protected by fixed forum rules and active admin moderation.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20 transition"
          >
            <BookOpen className="w-4 h-4 text-[#C89B3C]" />
            <span>{tx('ضوابط المنتدى الثابتة', 'Forum Rules')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPostError(null);
              setNewPostOpen(true);
            }}
            className="px-5 py-3 rounded-2xl bg-[#C89B3C] text-slate-950 font-black text-xs hover:bg-[#E5BE6A] transition shadow-md flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{tx('مشاركة جديدة (بهوية سرية أو باسمك)', 'New Post (Anonymous or Named)')}</span>
          </button>
        </div>
      </div>

      {/* Always-Visible Compact Fixed Charter Banner */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#122625] border border-[#0F5C5A]/20 dark:border-slate-800 shadow-sm space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-[#0F5C5A] dark:text-[#C89B3C]">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{tx('القواعد والضوابط الثابتة لمنتدى مجتمع الأسرة الآمن:', 'Fixed Safe Family Forum Rules:')}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="text-[11px] font-bold text-[#0F5C5A] dark:text-[#C89B3C] hover:underline"
          >
            {tx('قراءة الميثاق كاملاً', 'Read Full Charter')}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 font-semibold">
            🔒 {tx('يُتاح النشر بهوية مجهولة تماماً دون كشف اسمك', 'Post anonymously anytime without showing your real name')}
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 font-semibold">
            🚫 {tx('يُمنع التجاوز، الأرقام الشخصية، الروابط، أو الوصفات الطبية', 'No insults, phone numbers, links, or medical prescriptions')}
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 font-semibold">
            🛡️ {tx('رقابة إدارية مباشرة + تصفية تلقائية لأي مخالفة', 'Direct admin oversight + automatic violation filtering')}
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Category & Moderator Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition ${
              selectedCategory === 'all'
                ? 'bg-[#0F5C5A] text-white'
                : 'bg-white dark:bg-[#122625] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tx('كل الأقسام', 'All Topics')}
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-[#0F5C5A] text-white'
                  : 'bg-white dark:bg-[#122625] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {isModerator && (
          <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/30 p-1.5 rounded-2xl border border-amber-200 dark:border-amber-800">
            {[
              { id: 'all', label: tx('كل المشاركات', 'All Posts') },
              { id: 'flagged', label: tx('مُبلّغ عنها', 'Flagged') },
              { id: 'hidden', label: tx('المخفية', 'Hidden') }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModFilter(tab.id as any)}
                className={`px-3 py-1 rounded-xl text-[11px] font-black transition ${
                  modFilter === tab.id
                    ? 'bg-[#0F5C5A] text-white'
                    : 'text-amber-900 dark:text-amber-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">
          {tx('جاري تحميل موضوعات المنتدى...', 'Loading forum discussions...')}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
          {tx('لا توجد منشورات مطابقة في هذا التصنيف حالياً.', 'No posts match this filter yet.')}
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((p) => (
            <div
              key={p.id}
              className={`bg-white dark:bg-[#122625] rounded-3xl p-6 border shadow-sm space-y-4 ${
                p.isPinned
                  ? 'border-[#C89B3C] ring-1 ring-[#C89B3C]/30'
                  : p.status === 'flagged'
                    ? 'border-rose-400 bg-rose-50/30 dark:bg-rose-950/10'
                    : p.status === 'hidden'
                      ? 'border-slate-300 opacity-70'
                      : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0F5C5A] text-[#C89B3C] font-black text-sm flex items-center justify-center shrink-0">
                    {p.isAnonymous ? <Lock className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{p.authorDisplay}</h4>
                      {p.isPinned && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#C89B3C] text-slate-950 flex items-center gap-1">
                          <Pin className="w-3 h-3" />
                          {tx('مثبت من الإدارة', 'Pinned')}
                        </span>
                      )}
                      {isModerator && p.status !== 'published' && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white">
                          {p.status === 'flagged' ? tx(`مُبلّغ عنه (${p.reportCount || 1})`, 'Flagged') : tx('مخفي', 'Hidden')}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {formatDate(p.createdAt)} • {p.category}
                    </span>
                  </div>
                </div>

                {/* Moderator Quick Controls */}
                {isModerator && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdminModerate(p.id, { isPinned: !p.isPinned })}
                      className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-[10px] font-black hover:bg-amber-200 flex items-center gap-1"
                    >
                      <Pin className="w-3 h-3" />
                      <span>{p.isPinned ? tx('إلغاء التثبيت', 'Unpin') : tx('تثبيت', 'Pin')}</span>
                    </button>

                    {p.status !== 'published' ? (
                      <button
                        type="button"
                        onClick={() => handleAdminModerate(p.id, { status: 'published' })}
                        className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-[10px] font-black hover:bg-emerald-200"
                      >
                        {tx('اعتماد ونشر', 'Approve')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAdminModerate(p.id, { status: 'hidden' })}
                        className="px-2.5 py-1 rounded-xl bg-slate-200 text-slate-800 text-[10px] font-black hover:bg-slate-300 flex items-center gap-1"
                      >
                        <EyeOff className="w-3 h-3" />
                        <span>{tx('إخفاء', 'Hide')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleAdminDeletePost(p.id)}
                      className="px-2.5 py-1 rounded-xl bg-rose-100 text-rose-800 text-[10px] font-black hover:bg-rose-200 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{tx('حذف', 'Delete')}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">{p.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {p.content}
                </p>
              </div>

              {/* Replies Thread */}
              {p.replies.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  {p.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                        rep.isExpert
                          ? 'bg-[#0F5C5A]/10 dark:bg-[#0F5C5A]/25 border-[#0F5C5A]/30'
                          : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-[#0F5C5A] dark:text-[#C89B3C]">
                            {rep.authorDisplay}
                          </span>
                          {rep.isExpert && (
                            <span className="text-[10px] font-black bg-[#0F5C5A] text-white px-2 py-0.5 rounded-full">
                              {tx('رد متخصص معتمد', 'Verified Specialist')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400">{formatDate(rep.createdAt)}</span>
                          {isModerator && (
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteReply(rep.id)}
                              className="text-rose-600 hover:text-rose-700 p-1"
                              title={tx('حذف الرد', 'Delete Reply')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{rep.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions Footer */}
              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-semibold border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleLike(p.id)}
                    className="flex items-center gap-1 hover:text-rose-500 transition"
                  >
                    <Heart className="w-4 h-4" />
                    <span>{p.likesCount} {tx('تفاعل', 'likes')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyOpenPostId(replyOpenPostId === p.id ? null : p.id)}
                    className="flex items-center gap-1 hover:text-[#0F5C5A] dark:hover:text-[#C89B3C] transition font-bold"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>{p.replies.length} {tx('تعليق • أضف رداً', 'replies • Reply')}</span>
                  </button>
                </div>

                {!p.isPinned && (
                  <button
                    type="button"
                    onClick={() => handleReport(p.id)}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600 transition"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{tx('إبلاغ الرقيب', 'Report')}</span>
                  </button>
                )}
              </div>

              {/* Inline Reply Composer */}
              {replyOpenPostId === p.id && (
                <div className="pt-2 space-y-2.5 bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={tx('اكتب نصيحة طيبة أو مساندة أخوية تحفظ خصوصية صاحب المشكلة...', 'Write a respectful, supportive reply...')}
                    className="w-full bg-white dark:bg-[#0B1A19] p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-[#0F5C5A] h-20"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replyAnon}
                        onChange={(e) => setReplyAnon(e.target.checked)}
                        className="w-4 h-4 accent-[#0F5C5A]"
                      />
                      <span>{tx('الرد بهوية مجهولة (بدون إظهار اسمي)', 'Reply Anonymously')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleReplySubmit(p.id)}
                      className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-extrabold hover:bg-[#157A77] flex items-center gap-1.5"
                    >
                      <Send className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
                      <span>{tx('إرسال الرد', 'Post Reply')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Post Modal */}
      {newPostOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreatePost}
            className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                {tx('مشاركة جديدة في منتدى الأسرة الآمن', 'New Safe Family Forum Post')}
              </h3>
              <button
                type="button"
                onClick={() => setNewPostOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {postError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-bold">
                {postError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('القسم:', 'Category:')}
                </label>
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-bold focus:outline-none focus:border-[#0F5C5A]"
                >
                  {CATEGORIES.filter((c) => c !== 'قواعد وضوابط المنتدى').map((cat) => (
                    <option key={cat} value={cat} className="dark:bg-[#0B1A19]">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('عنوان الموضوع:', 'Topic Title:')}
                </label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={tx('اكتب عنواناً واضحاً ومختصراً...', 'Write a clear, concise title...')}
                  className="w-full bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-medium focus:outline-none focus:border-[#0F5C5A]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {tx('تفاصيل الاستفسار أو التجربة:', 'Details & Context:')}
                </label>
                <textarea
                  required
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder={tx('اشرح الموقف بأريحية تامة (يُمنع نشر أرقام هواتف أو أسماء حقيقية حفاظاً على سريتك)...', 'Share openly without personal phone numbers or links...')}
                  className="w-full bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-medium focus:outline-none focus:border-[#0F5C5A] h-28"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5C5A] rounded"
                  />
                  <span className="font-black text-emerald-900 dark:text-emerald-200">
                    {tx('الدخول والنشر بدون إظهار اسمي الحقيقي (هوية سرية مجهولة)', 'Post Anonymously (Hide Real Name)')}
                  </span>
                </label>

                {isAnonymous && (
                  <input
                    type="text"
                    value={customAlias}
                    onChange={(e) => setCustomAlias(e.target.value)}
                    placeholder={tx('لقب مستعار اختياري (مثال: زوج يبحث عن حل / أم حائرة)', 'Optional alias (e.g., Caring Parent)')}
                    className="w-full bg-white dark:bg-[#0B1A19] p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs focus:outline-none"
                  />
                )}
              </div>

              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreedToRules}
                  onChange={(e) => setAgreedToRules(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#0F5C5A] rounded shrink-0"
                />
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tx(
                    'أتعهد بالالتزام بضوابط وقواعد المنتدى الثابتة (الاحترام التام، عدم نشر أرقام أو روابط أو فتاوى/أدوية، والخضوع لرقابة إدارة ميثاق).',
                    'I agree to abide by all fixed Safe Forum rules and moderation guidelines.'
                  )}
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-[#0F5C5A] text-white font-extrabold text-xs hover:bg-[#157A77] transition shadow-md flex items-center justify-center gap-2 mt-2"
              >
                <Send className={`w-4 h-4 text-[#C89B3C] ${isAr ? 'rotate-180' : ''}`} />
                <span>{tx('نشر المشاركة الآن', 'Publish Post')}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Fixed Forum Rules Charter Modal */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1A19] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-black text-base text-[#0F5C5A] dark:text-[#C89B3C]">
                {tx('ضوابط وقواعد منتدى مجتمع الأسرة الآمن', 'Safe Family Forum Rules & Moderation Charter')}
              </h3>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {FIXED_RULES.map((rule, i) => (
                <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 font-semibold">
                  {rule}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="w-full py-2.5 rounded-2xl bg-[#0F5C5A] text-white font-bold text-xs"
            >
              {tx('فهمت وأوافق على الضوابط', 'Understood')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
