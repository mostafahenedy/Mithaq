import React, { useState, useRef } from 'react';
import {
  Headphones,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  PlusCircle,
  Bookmark,
  Clock,
  Radio,
  Upload,
  X,
  CheckCircle2,
  FileAudio,
  UserCheck,
  ExternalLink,
  Film,
  Sparkles,
  Volume2
} from 'lucide-react';
import { PodcastEpisode } from '../types';
import { MOCK_PODCASTS, MOCK_CONSULTANTS } from '../data/platformCatalog';
import { useLanguage } from '../contexts/LanguageContext';
import { AdSlot } from './AdSlot';

export const AudioLibraryModule: React.FC = () => {
  const { isAr, tx } = useLanguage();
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>(MOCK_PODCASTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedHost, setSelectedHost] = useState<string>('all');

  const [currentEpisode, setCurrentEpisode] = useState<PodcastEpisode>(MOCK_PODCASTS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [savedEpisodes, setSavedEpisodes] = useState<string[]>(['pod-real-silent-home']);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<'counseling' | 'stories' | 'disputes'>('counseling');
  const [newHostName, setNewHostName] = useState<string>('مستشارك الذكي العاطفي');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newAudioUrl, setNewAudioUrl] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const filteredEpisodes = episodes.filter((ep) => {
    const matchesCategory = selectedCategory === 'all' || ep.category === selectedCategory;
    const matchesHost = selectedHost === 'all' || ep.hostName === selectedHost;
    return matchesCategory && matchesHost;
  });

  const getCategoryLabel = (cat: string, fallback: string) => {
    if (isAr) return fallback;
    switch (cat) {
      case 'counseling':
        return 'Family Counseling';
      case 'stories':
        return 'Real-Life Stories';
      case 'disputes':
        return 'Conflict Resolution';
      default:
        return fallback;
    }
  };

  const stopSpeechSynthesis = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakEpisodeNarration = (ep: PodcastEpisode) => {
    if (ep.audioUrl) {
      stopSpeechSynthesis();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      isAr
        ? `${ep.title}. تقديم ${ep.hostName}. ${ep.description}`
        : `${ep.title}. Hosted by ${ep.hostName}. ${ep.description}`
    );
    utter.lang = isAr ? 'ar-SA' : 'en-US';
    utter.rate = playbackSpeed;
    window.speechSynthesis.speak(utter);
  };

  const DEFAULT_AMBIENT_URL =
    'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=soft-ambient-111154.mp3';

  const togglePlay = (ep?: PodcastEpisode) => {
    if (ep && ep.id !== currentEpisode.id) {
      stopSpeechSynthesis();
      setCurrentEpisode(ep);
      setIsPlaying(true);
      setCurrentTime(0);
      if (!ep.audioUrl) {
        speakEpisodeNarration(ep);
      }
      if (audioRef.current) {
        audioRef.current.src = ep.audioUrl || DEFAULT_AMBIENT_URL;
        audioRef.current.load();
        audioRef.current.playbackRate = playbackSpeed;
        audioRef.current.play().catch(() => {});
      }
    } else {
      if (isPlaying) {
        audioRef.current?.pause();
        stopSpeechSynthesis();
        setIsPlaying(false);
      } else {
        stopSpeechSynthesis();
        if (!currentEpisode.audioUrl) {
          speakEpisodeNarration(currentEpisode);
        }
        if (audioRef.current) {
          audioRef.current.playbackRate = playbackSpeed;
          audioRef.current.play().catch(() => {});
        }
        setIsPlaying(true);
      }
    }
  };

  const skipTime = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.min(
        Math.max(audioRef.current.currentTime + seconds, 0),
        duration || 9999
      );
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  const toggleSave = (id: string) => {
    if (savedEpisodes.includes(id)) {
      setSavedEpisodes(savedEpisodes.filter((item) => item !== id));
    } else {
      setSavedEpisodes([...savedEpisodes, id]);
    }
  };

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return '00:00';
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleFileUploadSim = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      const objectUrl = URL.createObjectURL(file);
      setNewAudioUrl(objectUrl);
    }
  };

  const handleAddEpisodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const hostConsultant = MOCK_CONSULTANTS.find((c) => c.name === newHostName);
    const categoryAr =
      newCategory === 'counseling' ? 'إرشاد أسري' : newCategory === 'stories' ? 'قصص واقعية' : 'خلافات أسرية';

    const newEp: PodcastEpisode = {
      id: `pod-custom-${Date.now()}`,
      title: newTitle,
      hostName: newHostName,
      hostTitle: hostConsultant?.title || tx('مستشار ميثاق الأسري', 'Mithaq Family Counselor'),
      hostAvatar:
        hostConsultant?.avatar ||
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      duration: tx('20 دقيقة', '20 min'),
      category: newCategory,
      categoryAr,
      publishedDate: tx('اليوم', 'Today'),
      listensCount: 1,
      isFeatured: true,
      audioUrl:
        newAudioUrl ||
        'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=soft-ambient-111154.mp3',
      description:
        newDescription ||
        tx(
          'حلقة جديدة تم إضافتها بنجاح إلى منصة ميثاق الصوتية.',
          'New episode published to the Mithaq audio library.'
        ),
    };

    stopSpeechSynthesis();
    setEpisodes([newEp, ...episodes]);
    setCurrentEpisode(newEp);
    setCurrentTime(0);
    setIsPlaying(true);
    setIsUploadModalOpen(false);
    if (audioRef.current) {
      audioRef.current.src = newEp.audioUrl || DEFAULT_AMBIENT_URL;
      audioRef.current.load();
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.play().catch(() => {});
    }

    setNewTitle('');
    setNewDescription('');
    setNewAudioUrl('');
    setUploadedFileName('');

    setSuccessToast(
      tx('تم إضافة الحلقة الصوتية بنجاح وتجهيزها للتشغيل!', 'Audio episode added and ready to play!')
    );
    setTimeout(() => setSuccessToast(null), 4000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 start-6 z-50 bg-[#0F5C5A] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 border border-emerald-400/30">
          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          <span className="text-sm font-bold">{successToast}</span>
        </div>
      )}

      {/* Main Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0F5C5A] via-[#123E3C] to-[#0B1A19] rounded-3xl p-6 sm:p-10 text-white shadow-2xl border border-[#C89B3C]/30">
        <div className="absolute top-0 start-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(200,155,60,0.15),transparent_50%)] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C89B3C]/20 border border-[#C89B3C]/40 text-[#E5C178] text-xs font-semibold backdrop-blur-md">
              <Radio className="w-4 h-4 animate-pulse text-[#C89B3C]" />
              {tx('المكتبة الصوتية والبودكاست الأسري', 'Family Podcast & Audio Library')}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-snug">
              {tx('حلقات الإرشاد الأسري والقصص الواقعية', 'Family Guidance Episodes & Real Stories')}
            </h1>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              {tx(
                'استمع إلى حلقات صوتية موجهة في الإرشاد الأسري وقصص وتجارب التعامل مع الخلافات الأسرية يقدمها نخبة من مستشاري ميثاق.',
                'Listen to guided counseling sessions and real conflict-resolution stories hosted by Mithaq specialists.'
              )}
            </p>
          </div>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="group flex items-center gap-3 bg-[#C89B3C] hover:bg-[#b08630] text-slate-950 font-bold px-6 py-3.5 rounded-2xl shadow-xl transition-all transform hover:-translate-y-0.5 active:translate-y-0 shrink-0"
          >
            <PlusCircle className="w-5 h-5 text-slate-950 group-hover:rotate-90 transition-transform" />
            <span>{tx('إضافة / رفع حلقة جديدة', 'Upload New Episode')}</span>
          </button>
        </div>
      </div>

      {/* Audio Player Bar */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
        <audio
          ref={audioRef}
          preload="metadata"
          src={
            currentEpisode.audioUrl ||
            'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=soft-ambient-111154.mp3'
          }
          onTimeUpdate={() => {
            if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
          }}
          onLoadedMetadata={() => {
            if (audioRef.current) setDuration(audioRef.current.duration);
          }}
          onEnded={() => setIsPlaying(false)}
        />

        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Episode Info */}
          <div className="flex items-center gap-4 w-full lg:w-1/3">
            <div className="relative shrink-0">
              <img
                src={currentEpisode.hostAvatar}
                alt={currentEpisode.hostName}
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#C89B3C]/50 shadow-md"
              />
              <div className="absolute -bottom-1 -end-1 bg-[#0F5C5A] text-white p-1 rounded-full text-xs">
                <Headphones className="w-3.5 h-3.5 text-[#C89B3C]" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-[#C89B3C] bg-[#C89B3C]/10 px-2.5 py-0.5 rounded-full inline-block mb-1">
                {getCategoryLabel(currentEpisode.category, currentEpisode.categoryAr)}
              </span>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                {currentEpisode.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tx('تقديم:', 'Host:')} {currentEpisode.hostName}{' '}
                {currentEpisode.hostTitle ? `• ${currentEpisode.hostTitle}` : ''}
              </p>
            </div>
          </div>

          {/* Controls & Progress */}
          <div className="w-full lg:w-1/2 space-y-2">
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => skipTime(-15)}
                title={tx('تراجع 15 ثانية', 'Rewind 15s')}
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#0F5C5A] dark:hover:text-[#C89B3C] transition"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                onClick={() => togglePlay()}
                className="w-12 h-12 rounded-full bg-[#0F5C5A] hover:bg-[#0A4241] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>

              <button
                onClick={() => skipTime(15)}
                title={tx('تقديم 15 ثانية', 'Forward 15s')}
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#0F5C5A] dark:hover:text-[#C89B3C] transition"
              >
                <RotateCw className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
              <span>{formatTime(currentTime)}</span>
              <div className="relative flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden cursor-pointer">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCurrentTime(val);
                    if (audioRef.current) audioRef.current.currentTime = val;
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div
                  className="h-full bg-gradient-to-r from-[#0F5C5A] to-[#C89B3C] rounded-full"
                  style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                />
              </div>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Speed & Tools */}
          <div className="flex items-center justify-end gap-3 w-full lg:w-auto shrink-0">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1" dir="ltr">
              {[1, 1.25, 1.5, 2].map((speed) => (
                <button
                  key={speed}
                  onClick={() => handleSpeedChange(speed)}
                  className={`px-2 py-1 text-xs rounded-lg font-bold transition ${
                    playbackSpeed === speed
                      ? 'bg-[#0F5C5A] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>

            <button
              onClick={() => toggleSave(currentEpisode.id)}
              className={`p-2.5 rounded-xl border transition ${
                savedEpisodes.includes(currentEpisode.id)
                  ? 'bg-[#C89B3C]/10 border-[#C89B3C] text-[#C89B3C]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Consultants */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
          {[
            { id: 'all', label: tx('جميع الحلقات', 'All Episodes') },
            { id: 'stories', label: tx('قصص واقعية', 'Real-Life Stories') },
            { id: 'counseling', label: tx('إرشاد أسري', 'Counseling') },
            { id: 'disputes', label: tx('خلافات أسرية', 'Disputes') },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-[#0F5C5A] text-white shadow-md'
                  : 'bg-white dark:bg-[#122625] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-[#122625] p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <UserCheck className="w-4 h-4 text-[#0F5C5A] dark:text-[#C89B3C] ms-2" />
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{tx('المستشار:', 'Host:')}</span>
          <select
            value={selectedHost}
            onChange={(e) => setSelectedHost(e.target.value)}
            className="bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer pe-1"
          >
            <option value="all" className="dark:bg-[#122625]">
              {tx('الكل (جميع الحلقات)', 'All Episodes & Hosts')}
            </option>
            <option value="مصطفى هنيدي" className="dark:bg-[#122625]">
              {tx('مصطفى هنيدي (سلسلة قصص واقعية)', 'Mustafa Henedy (Real-Life Stories)')}
            </option>
            <option value="مستشارك الذكي العاطفي" className="dark:bg-[#122625]">
              {tx('مستشارك الذكي العاطفي (إرشاد أسري وزوجي)', 'Smart Emotional Advisor')}
            </option>
            <option value="مستشارك الذكي الأسري" className="dark:bg-[#122625]">
              {tx('مستشارك الذكي الأسري (تربية وسلوك)', 'Smart Family Advisor')}
            </option>
            <option value="مستشارك الذكي النفسي" className="dark:bg-[#122625]">
              {tx('مستشارك الذكي النفسي (توجيه ودعم نفسي)', 'Smart Psychological Advisor')}
            </option>
          </select>
        </div>
      </div>

      {/* Distinctive 'قصص واقعية' Spotlight Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#062322] via-[#0B3F3D] to-[#071D1C] p-6 sm:p-8 border-2 border-[#C89B3C]/60 shadow-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C89B3C]/20 border border-[#C89B3C]/50 text-[#F5D06B] text-xs font-black">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tx('سلسلة حصرية داخل المكتبة الصوتية', 'Exclusive Series inside the Audio Library')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#F5D06B] tracking-tight flex items-center gap-2.5">
              <Film className="w-7 h-7 text-[#F5D06B] shrink-0" />
              <span>{tx('قصص واقعية', 'Real-Life Stories')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-white/90 max-w-2xl leading-relaxed">
              {tx(
                'حلقات صوتية وفيديوهات مستلهمة من تجارب حقيقية داخل البيوت العربية، لنستخلص منها الدروس العملية ونحفظ الخصوصية بالكامل.',
                'Audio & video episodes inspired by real family experiences, highlighting practical takeaways while preserving full privacy.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSelectedCategory('stories')}
            className="px-5 py-2.5 rounded-2xl bg-[#C89B3C] hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg transition shrink-0"
          >
            {tx('عرض جميع حلقات قصص واقعية', 'View All Real-Life Stories')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {episodes
            .filter((ep) => ep.category === 'stories')
            .map((storyEp) => {
              const isThisPlaying = currentEpisode.id === storyEp.id && isPlaying;
              const isRecordedEpisode = Boolean(storyEp.audioUrl && storyEp.audioUrl.startsWith('/assets/'));
              return (
                <div
                  key={storyEp.id}
                  className={`p-4 sm:p-5 rounded-2xl bg-[#071D1C]/95 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isRecordedEpisode ? 'border-[#F5D06B]/80 shadow-lg' : 'border-[#C89B3C]/40'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block text-[10px] font-black px-2.5 py-0.5 rounded-md bg-white/10 text-[#F5D06B]">
                        {tx('قصص واقعية', 'Real-Life Stories')} • {storyEp.duration}
                      </span>
                      {isRecordedEpisode && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-md bg-[#F5D06B] text-slate-950">
                          <Volume2 className="w-3 h-3" />
                          {tx('حلقة صوتية كاملة', 'Full Recorded Audio')}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-[#F5D06B] leading-snug">{storyEp.title}</h3>
                    <p className="text-xs text-white/85 line-clamp-2">{storyEp.description}</p>
                    <p className="text-[11px] font-semibold text-emerald-200/80">
                      {tx('بصوت:', 'Narrated by:')} {storyEp.hostName}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => togglePlay(storyEp)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition ${
                      isThisPlaying
                        ? 'bg-[#F5D06B] text-slate-950'
                        : 'bg-[#0F5C5A] hover:bg-[#157A77] text-white border border-[#C89B3C]/50'
                    }`}
                  >
                    {isThisPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    <span>{isThisPlaying ? tx('إيقاف', 'Pause') : tx('استماع الآن', 'Listen Now')}</span>
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* Episode Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEpisodes.map((ep) => {
          const isCurrent = currentEpisode.id === ep.id;
          const isThisPlaying = isCurrent && isPlaying;

          return (
            <div
              key={ep.id}
              className={`group relative bg-white dark:bg-[#122625] rounded-3xl p-6 shadow-md border transition-all duration-300 hover:shadow-xl flex flex-col justify-between ${
                isCurrent
                  ? 'ring-2 ring-[#0F5C5A] dark:ring-[#C89B3C] border-transparent'
                  : 'border-slate-200 dark:border-slate-800 hover:border-[#0F5C5A]/30'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={ep.hostAvatar}
                      alt={ep.hostName}
                      className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#0F5C5A]/20"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{ep.hostName}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ep.hostTitle || tx('مستشار أسري', 'Family Counselor')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold text-[#0F5C5A] dark:text-[#E5C178] bg-[#0F5C5A]/10 dark:bg-white/5 px-2.5 py-1 rounded-md">
                      {getCategoryLabel(ep.category, ep.categoryAr)}
                    </span>
                    {ep.audioUrl && (ep.audioUrl.startsWith('/assets/') || ep.audioUrl.startsWith('blob:')) && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-[#F5D06B] bg-[#C89B3C]/15 px-2 py-0.5 rounded-md">
                        <Volume2 className="w-3 h-3" />
                        {tx('تسجيل كامل', 'Full Audio')}
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug mb-2 group-hover:text-[#0F5C5A] dark:group-hover:text-[#C89B3C] transition-colors">
                  {ep.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed mb-4">
                  {ep.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {ep.duration}
                  </span>
                  <span>•</span>
                  <span>
                    {ep.listensCount.toLocaleString(isAr ? 'ar-EG' : 'en-US')} {tx('استماع', 'plays')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => toggleSave(ep.id)} className="p-2 text-slate-400 hover:text-[#C89B3C] transition">
                    <Bookmark className={`w-4 h-4 ${savedEpisodes.includes(ep.id) ? 'fill-[#C89B3C] text-[#C89B3C]' : ''}`} />
                  </button>

                  <button
                    onClick={() => togglePlay(ep)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all shadow-sm ${
                      isThisPlaying ? 'bg-[#C89B3C] text-slate-950' : 'bg-[#0F5C5A] text-white hover:bg-[#0A4241]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>{tx('إيقاف', 'Pause')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{tx('تشغيل', 'Play')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Curated Dr. Yasser Al-Hazimi Episodes & Series */}
      <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0F5C5A] text-[#C89B3C] flex items-center justify-center shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                {tx('لقاءات وحلقات مختارة — د. ياسر الحزيمي', 'Featured Episodes & Lectures — Dr. Yasser Al-Hazimi')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tx('حلقات حقيقية في نجاح العلاقات الزوجية والأسرية وبناء الشخصية القوية', 'Renowned Arabic episodes on healthy relationships, boundaries, and personal strength')}
              </p>
            </div>
          </div>

          <a
            href="https://www.youtube.com/results?search_query=%D9%8A%D8%A7%D8%B3%D8%B1+%D8%A7%D9%84%D8%AD%D8%B2%D9%8A%D9%85%D9%8A+%D8%A7%D9%84%D8%B9%D9%84%D8%A7%D9%82%D8%A7%D8%AA"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#0F5C5A] text-white text-xs font-extrabold hover:bg-[#157A77] transition flex items-center gap-1.5"
          >
            <span>{tx('باقي حلقات ودورات د. ياسر الحزيمي', 'More Episodes by Dr. Al-Hazimi')}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C89B3C]" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              badge: tx('بودكاست فنجان • إذاعة ثمانية', 'Finjan Podcast • Thmanyah'),
              title: tx('كيف تنجح العلاقات — د. ياسر الحزيمي', 'How Relationships Succeed — Dr. Yasser Al-Hazimi'),
              summary: tx('أركان العلاقات الإنسانية، التوازن بين اللطف والحزم (السيف والغمد والدرع)، ووضع الحدود الصحية دون قسوة.', 'Core pillars of relationships, balancing warmth and firmness, and setting healthy boundaries.'),
              url: 'https://www.youtube.com/results?search_query=%D9%8A%D8%A7%D8%B3%D8%B1+%D8%A7%D9%84%D8%AD%D8%B2%D9%8A%D9%85%D9%8A+%D9%83%D9%8A%D9%81+%D8%AA%D9%86%D8%AC%D8%AD+%D8%A7%D9%84%D8%B9%D9%84%D8%A7%D9%82%D8%A7%D8%AA+%D9%81%D9%86%D8%AC%D8%A7%D9%86'
            },
            {
              badge: tx('دورة تدريبية كاملة', 'Complete Training Series'),
              title: tx('الشخصية القوية وبناء تقدير الذات', 'Strong Personality & Self-Esteem'),
              summary: tx('تأصيل نفسي وتربوي للفرق بين الثقة الحقيقية والغرور، وكيف تعبّر عن احتياجاتك في الأسرة بوضوح واحترام.', 'Distinguishing healthy confidence from ego and expressing family needs respectfully.'),
              url: 'https://www.youtube.com/results?search_query=%D8%A7%D9%84%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9+%D8%A7%D9%84%D9%82%D9%88%D9%8A%D8%A9+%D9%8A%D8%A7%D8%B3%D8%B1+%D8%A7%D9%84%D8%AD%D8%B2%D9%8A%D9%85%D9%8A'
            },
            {
              badge: tx('محاضرات الأسرة والتربية', 'Family & Parenting Lectures'),
              title: tx('فهم النفسيات وإدارة الخلافات اليومية', 'Understanding Personalities & Daily Conflict'),
              summary: tx('سلسلة لقاءات حول الذكاء الاجتماعي داخل البيت، احتواء التوتر، وحماية الأسرة من التعلق المرضي.', 'Insights on emotional intelligence at home, easing tension, and healthy family attachment.'),
              url: 'https://www.youtube.com/results?search_query=%D9%8A%D8%A7%D8%B3%D8%B1+%D8%A7%D9%84%D8%AD%D8%B2%D9%8A%D9%85%D9%8A+%D8%AA%D8%B1%D8%A8%D9%8A%D8%A9+%D8%A7%D9%84%D8%A7%D8%A8%D9%86%D8%A7%D8%A1+%D9%88%D8%A7%D9%84%D8%B2%D9%88%D8%A7%D8%AC'
            }
          ].map((item, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#072B2A] text-white border border-[#C89B3C]/50 flex flex-col justify-between space-y-4 shadow-md">
              <div className="space-y-2">
                <span className="inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#C89B3C] text-slate-950">
                  {item.badge}
                </span>
                <h4 className="font-black text-base text-[#F5D06B] leading-snug">{item.title}</h4>
                <p className="text-xs text-white/90 leading-relaxed">{item.summary}</p>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black flex items-center justify-center gap-1.5 transition border border-white/20"
              >
                <span>{tx('مشاهدة واستماع على يوتيوب', 'Watch & Listen on YouTube')}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#C89B3C]" />
              </a>
            </div>
          ))}
        </div>
      </div>

      <AdSlot variant="banner" />

      {/* Upload/Add New Episode Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white dark:bg-[#122625] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 relative">
            <button
              onClick={() => setIsUploadModalOpen(false)}
              className="absolute top-5 end-5 text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] rounded-2xl">
                <FileAudio className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  {tx('إضافة حلقة صوتية جديدة', 'Publish New Audio Episode')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tx('أدخل معلومات الحلقة والملف الصوتي لنشرها في المكتبة', 'Enter episode details and audio file to publish')}
                </p>
              </div>
            </div>

            <form onSubmit={handleAddEpisodeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('عنوان الحلقة الصوتية *', 'Episode Title *')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={tx(
                    'مثال: الحلقة 6: حل الخلافات الأسرية بهدوء والتفاهم الزوجي',
                    'e.g. Episode 6: Resolving Marital Disagreements Calmly'
                  )}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5C5A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('تصنيف الحلقة', 'Category')}
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5C5A]"
                  >
                    <option value="counseling">{tx('إرشاد أسري', 'Family Counseling')}</option>
                    <option value="stories">{tx('قصص واقعية', 'Real-Life Stories')}</option>
                    <option value="disputes">{tx('خلافات أسرية', 'Conflict Resolution')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('المستشار المقدم *', 'Host Specialist *')}
                  </label>
                  <select
                    value={newHostName}
                    onChange={(e) => setNewHostName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5C5A]"
                  >
                    <option value="مستشارك الذكي العاطفي">{tx('مستشارك الذكي العاطفي (إرشاد عاطفي وزوجي)', 'Smart Emotional Advisor')}</option>
                    <option value="مستشارك الذكي الأسري">{tx('مستشارك الذكي الأسري (تربية وسلوك)', 'Smart Family Advisor')}</option>
                    <option value="مستشارك الذكي النفسي">{tx('مستشارك الذكي النفسي (توجيه ودعم نفسي)', 'Smart Psychological Advisor')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('وصف مختصر عن الحلقة', 'Short Description')}
                </label>
                <textarea
                  rows={3}
                  placeholder={tx(
                    'اكتب نبذة عن المحاور أو القصة الأسرية التي تناقشها الحلقة...',
                    'Briefly describe the themes or story covered in this episode...'
                  )}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5C5A]"
                />
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {tx('رفع الملف الصوتي (MP3 / WAV / M4A) أو إضافة الرابط', 'Upload Audio File (MP3 / WAV / M4A) or URL')}
                </label>

                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F5C5A] rounded-2xl p-4 text-center cursor-pointer transition relative">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUploadSim}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-7 h-7 text-[#0F5C5A] dark:text-[#C89B3C] mx-auto mb-1" />
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {uploadedFileName
                      ? tx(`الملف المختار: ${uploadedFileName}`, `Selected file: ${uploadedFileName}`)
                      : tx('اضغط هنا لرفع الملف الصوتي من جهازك', 'Click to choose an audio file from your device')}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {tx('يدعم جميع صيغ الصوت المباشرة', 'Supports all standard audio formats')}
                  </p>
                </div>

                <div className="text-center text-xs text-slate-400 my-1">
                  {tx('أو أدخل رابط صوتي مباشر:', 'Or paste a direct audio URL:')}
                </div>

                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://example.com/audio-episode.mp3"
                  value={newAudioUrl}
                  onChange={(e) => setNewAudioUrl(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#0F5C5A]"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  {tx('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-[#0F5C5A] hover:bg-[#0A4241] text-white shadow-md transition"
                >
                  {tx('نشر الحلقة في المنصة', 'Publish Episode')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
