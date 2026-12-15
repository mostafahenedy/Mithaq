import React, { useState } from 'react';
import { Users, Plus, Sparkles, User } from 'lucide-react';
import { MOCK_CHILD_PROFILES } from '../data/platformCatalog';
import { ChildProfile, User as UserType } from '../types';
import { PaywallGate } from './PaywallGate';
import { useLanguage } from '../contexts/LanguageContext';

interface ChildProfileModuleProps {
  user: UserType;
  onUpgradeClick: () => void;
}

export function ChildProfileModule({ user, onUpgradeClick }: ChildProfileModuleProps) {
  const { isAr, tx } = useLanguage();
  const [children, setChildren] = useState<ChildProfile[]>(MOCK_CHILD_PROFILES);
  const [activeChildId, setActiveChildId] = useState<string>(children[0]?.id || '');
  const [showAddModal, setShowAddModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(8);
  const [newStage, setNewStage] = useState(isAr ? 'الابتدائية' : 'Elementary School');
  const [newTraits, setNewTraits] = useState(isAr ? 'ذكي، كثير الحركة' : 'Curious, Energetic');
  const [newChallenges, setNewChallenges] = useState(
    isAr ? 'عناد بسيط عند التلفاز' : 'Mild resistance around screen time'
  );

  const activeChild = children.find((c) => c.id === activeChildId) || children[0];

  const handleAddChild = () => {
    if (!newName.trim()) return;
    const splitSep = newTraits.includes('،') ? '،' : ',';
    const challengeSep = newChallenges.includes('،') ? '،' : ',';
    const newChild: ChildProfile = {
      id: 'ch-' + Date.now(),
      name: newName,
      age: Number(newAge),
      gender: 'boy',
      schoolStage: newStage,
      traits: newTraits.split(splitSep).map((t) => t.trim()).filter(Boolean),
      habits: isAr ? ['القراءة اليومية', 'الأنشطة الحركية'] : ['Daily reading', 'Active play'],
      strengths: isAr ? ['الاستجابة للثناء والتقدير'] : ['Responds warmly to praise & encouragement'],
      challenges: newChallenges.split(challengeSep).map((c) => c.trim()).filter(Boolean),
      notes: isAr
        ? 'تم إنشاء الملف لمتابعة التطور التربوي مع مستشارك الذكي.'
        : 'Profile created to track developmental growth with Your Smart Advisor.',
    };

    setChildren([...children, newChild]);
    setActiveChildId(newChild.id);
    setShowAddModal(false);
    setNewName('');
  };

  return (
    <PaywallGate
      user={user}
      requiredTier="plus"
      featureTitle={tx(
        'ملف الأطفال والتقارير التربوية الأسبوعية (Plus)',
        'Child Profiles & Weekly Parenting Reports (Plus)'
      )}
      featureDescription={tx(
        'أنشئ ملفات سلوكية مخصصة لكل طفل لتتبع مراحل النمو، العادات، والتحديات مع توصيات تربوية دقيقة من مستشارك الذكي.',
        'Create tailored behavioral profiles for each child to track milestones, habits, and challenges with personalized Smart Advisor parenting guidance.'
      )}
      benefits={
        isAr
          ? [
              'إضافة ملفات متعددة لكل الأبناء',
              'تحليل السمات الشخصية ونقاط القوة والتحديات',
              'تقارير سلوكية وتربوية أسبوعية مخصصة',
              'توصيات عملية للتعامل مع المراهقة والشاشات',
            ]
          : [
              'Create separate profiles for every child',
              'Personality traits, strengths & challenges tracking',
              'Weekly personalized behavioral & parenting reports',
              'Practical tips for screen time & teen communication',
            ]
      }
      onUpgradeClick={onUpgradeClick}
    >
      <div className="max-w-5xl mx-auto space-y-6 py-4 px-2 sm:px-4">
        {/* Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white shadow-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-100 text-xs font-bold backdrop-blur-md">
            <Users className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>{tx('ملف نمو الأبناء المخصص', 'Personalized Child Growth Profiles')}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black">
            {tx('ملف الأطفال والتربية الذكية 👶', 'Child Profiles & Smart Parenting 👶')}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed max-w-2xl font-medium">
            {tx(
              'متابعة السلوك، المراحل العمرية، ونقاط القوة لدى أطفالك. يقدم مستشارك الذكي نصائح تربوية دقيقة ومخصصة لشخصية كل طفل.',
              "Track behavior, developmental stages, and strengths for your children. Your Smart Advisor provides tailored guidance for each child's personality."
            )}
          </p>
        </div>

        {/* Children Tabs & Add Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#122625] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 overflow-x-auto">
            {children.map((child) => (
              <button
                key={child.id}
                onClick={() => setActiveChildId(child.id)}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 ${
                  activeChildId === child.id
                    ? 'bg-[#0F5C5A] text-white shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#C89B3C]" />
                <span>
                  {child.name} ({child.age} {tx('سنة', 'yrs')})
                </span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 font-bold text-xs hover:bg-emerald-200 transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{tx('إضافة طفل جديد', 'Add New Child')}</span>
          </button>
        </div>

        {/* Selected Child Profile Overview */}
        {activeChild && (
          <div className="space-y-6">
            {/* Main Info Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#122625] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#0F5C5A]/10 text-[#0F5C5A] dark:text-[#C89B3C] font-black text-2xl flex items-center justify-center">
                    {activeChild.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-slate-900 dark:text-white">{activeChild.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {activeChild.schoolStage} • {activeChild.age} {tx('سنوات', 'years old')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <Sparkles className="w-4 h-4 text-[#C89B3C]" />
                  <span>{tx('خطة المتابعة التربوية نشطة مع مستشارك الذكي', 'Active Parenting Plan with Smart Advisor')}</span>
                </div>
              </div>

              {/* Traits, Strengths, Challenges Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {/* Traits */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <span className="text-xs font-extrabold text-[#0F5C5A] dark:text-[#C89B3C]">
                    {tx('سمات الشخصية', 'Personality Traits')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeChild.traits.map((t, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Strengths */}
                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                    {tx('نقاط القوة والإبداع', 'Strengths & Creativity')}
                  </span>
                  <ul className="space-y-1">
                    {activeChild.strengths.map((s, i) => (
                      <li key={i} className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Challenges */}
                <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
                  <span className="text-xs font-extrabold text-amber-800 dark:text-amber-400">
                    {tx('تحديات سلوكية نطورها', 'Behavioral Growth Areas')}
                  </span>
                  <ul className="space-y-1">
                    {activeChild.challenges.map((c, i) => (
                      <li key={i} className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* AI Tailored Guidance for this child */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-[#0F5C5A]/10 via-[#0F5C5A]/5 to-transparent border border-[#0F5C5A]/20 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#0F5C5A] text-[#C89B3C] font-black text-sm flex items-center justify-center">
                  {tx('م', 'M')}
                </div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  {tx(`توجيهات مستشارك الذكي الخاصة بالطفل/ة (${activeChild.name})`, `Smart Advisor Guidance for ${activeChild.name}`)}
                </h3>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {tx(
                  `بناءً على سمات ${activeChild.name} في مرحلة (${activeChild.schoolStage})، يُوصى بالاعتماد على أسلوب "الحزم الدافئ". إعطاء خيارات محددة بدلاً من الأوامر المباشرة يقلل مقاومة العناد بنسبة 70%.`,
                  `Based on ${activeChild.name}'s profile in (${activeChild.schoolStage}), we recommend a "warm firmness" approach. Offering bounded choices instead of direct commands reduces stubborn pushback by up to 70%.`
                )}
              </p>

              <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <span className="font-bold text-[#0F5C5A] dark:text-[#C89B3C] block">
                  {tx('تمرين التشجيع الأسبوعي:', 'Weekly Encouragement Exercise:')}
                </span>
                <p className="text-slate-600 dark:text-slate-300">
                  {tx(
                    'خصص 5 دقائق يومياً للحديث عن مهارة أتقنها اليوم وافخر به أمامه بصوت واضح.',
                    'Dedicate 5 minutes daily to highlight a specific skill or effort your child mastered today with warm, explicit praise.'
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Add Child Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#122625] p-6 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 space-y-4 shadow-2xl">
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {tx('إضافة ملف طفل جديد', 'Add New Child Profile')}
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {tx('اسم الطفل:', "Child's Name:")}
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={tx('مثال: خالد', 'e.g. Adam')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {tx('العمر (سنوات):', 'Age (years):')}
                    </label>
                    <input
                      type="number"
                      value={newAge}
                      onChange={(e) => setNewAge(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {tx('المرحلة الدراسية:', 'School Stage:')}
                    </label>
                    <input
                      type="text"
                      value={newStage}
                      onChange={(e) => setNewStage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {tx('أبرز السمات السلوكية (مفصولة بفواصل):', 'Key Traits (comma-separated):')}
                  </label>
                  <input
                    type="text"
                    value={newTraits}
                    onChange={(e) => setNewTraits(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {tx('أبرز التحديات الحالية:', 'Current Challenges:')}
                  </label>
                  <input
                    type="text"
                    value={newChallenges}
                    onChange={(e) => setNewChallenges(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleAddChild}
                  className="flex-1 py-2.5 rounded-xl bg-[#0F5C5A] text-white font-bold text-xs hover:bg-[#157A77]"
                >
                  {tx('إضافة الملف', 'Add Profile')}
                </button>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
                >
                  {tx('إلغاء', 'Cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PaywallGate>
  );
}
