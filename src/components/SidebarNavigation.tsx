import React, { useState } from 'react';
import {
  Activity,
  Atom,
  Award,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronRight,
  Dna,
  FileCode,
  Flame,
  Globe,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Sun,
  TestTube,
  User,
  Zap,
} from 'lucide-react';
import { Experiment, Language, SubjectCategory, UserProfile } from '../types';
import { translations } from '../i18n/translations';

interface Props {
  experiments: Experiment[];
  selectedExpId: string;
  onSelectExperiment: (id: string) => void;
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onOpenQuiz: () => void;
  onOpenNotebook: () => void;
  onOpenUploader: () => void;
  onOpenChatbot: () => void;
  isChatbotOpen?: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export const SidebarNavigation: React.FC<Props> = ({
  experiments,
  selectedExpId,
  onSelectExperiment,
  currentLang,
  onLanguageChange,
  user,
  onOpenAuth,
  onOpenQuiz,
  onOpenNotebook,
  onOpenUploader,
  onOpenChatbot,
  isChatbotOpen,
  isCollapsed,
  onToggleCollapse,
  theme = 'dark',
  onToggleTheme,
}) => {
  const t = translations[currentLang];
  const [searchTerm, setSearchTerm] = useState('');

  // Category expansion states (default all open)
  const [openCategories, setOpenCategories] = useState<Record<SubjectCategory, boolean>>({
    physics: true,
    chemistry: true,
    biology: true,
  });

  const toggleCategory = (cat: SubjectCategory) => {
    setOpenCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  // Filter experiments by search
  const filterBySearch = (list: Experiment[]) => {
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter((e) => {
      const title = (t[e.titleKey] || e.id).toLowerCase();
      const desc = (t[e.descriptionKey] || '').toLowerCase();
      return title.includes(term) || desc.includes(term) || e.id.toLowerCase().includes(term);
    });
  };

  const physicsExps = filterBySearch(experiments.filter((e) => e.category === 'physics'));
  const chemistryExps = filterBySearch(experiments.filter((e) => e.category === 'chemistry'));
  const biologyExps = filterBySearch(experiments.filter((e) => e.category === 'biology'));

  const categories = [
    {
      id: 'physics' as SubjectCategory,
      title: currentLang === 'en' ? 'Physics / ፊዚክስ' : t.physics,
      icon: Zap,
      color: 'text-cyan-400',
      bgActive: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
      count: physicsExps.length,
      items: physicsExps,
    },
    {
      id: 'chemistry' as SubjectCategory,
      title: currentLang === 'en' ? 'Chemistry / ኬሚስትሪ' : t.chemistry,
      icon: TestTube,
      color: 'text-emerald-400',
      bgActive: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      count: chemistryExps.length,
      items: chemistryExps,
    },
    {
      id: 'biology' as SubjectCategory,
      title: currentLang === 'en' ? 'Biology / ባዮሎጂ' : t.biology,
      icon: Dna,
      color: 'text-purple-400',
      bgActive: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
      count: biologyExps.length,
      items: biologyExps,
    },
  ];

  if (isCollapsed) {
    return (
      <aside className="hidden lg:flex w-16 h-screen sticky top-0 z-40 bg-slate-950/90 border-r border-white/10 backdrop-blur-2xl flex-col justify-between items-center py-4 px-2 shrink-0 transition-all duration-300">
        <div className="flex flex-col items-center gap-4 w-full">
          {/* Expand Toggle */}
          <button
            onClick={onToggleCollapse}
            title="Expand Sidebar Navigation"
            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-500/40 text-cyan-400 flex items-center justify-center transition-all shadow-md"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </button>

          {/* Icon Brand */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Atom className="w-5 h-5 text-slate-950 animate-spin-slow" />
          </div>

          <div className="w-full h-px bg-white/10 my-1" />

          {/* Mini Subject Quick Launchers */}
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  onToggleCollapse();
                  if (cat.items[0]) onSelectExperiment(cat.items[0].id);
                }}
                title={`${cat.title} (${cat.count})`}
                className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                  cat.items.some((i) => i.id === selectedExpId)
                    ? cat.bgActive
                    : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-400'
                }`}
              >
                <Icon className={`w-5 h-5 ${cat.color}`} />
              </button>
            );
          })}
        </div>

        {/* Bottom Profile Mini & AI Chatbot */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          <button
            onClick={onOpenChatbot}
            title="AI Lab Tutor Chatbot"
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
              isChatbotOpen
                ? 'bg-gradient-to-tr from-cyan-500 to-blue-600 text-slate-950 border-cyan-400 font-bold shadow-lg shadow-cyan-500/40'
                : 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-500/40 text-cyan-300'
            }`}
          >
            <Bot className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenAuth}
            title={user ? user.name : 'Sign In'}
            className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center font-bold text-sm shadow-md"
          >
            {user ? user.name.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <>
      {/* Mobile Backdrop Overlay when sidebar is open on small screens */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
        onClick={onToggleCollapse}
      />

      <aside className="fixed lg:sticky top-0 left-0 z-50 lg:z-40 w-80 h-screen bg-slate-950/95 border-r border-white/10 backdrop-blur-2xl flex flex-col justify-between shrink-0 transition-all duration-300 shadow-2xl overflow-hidden">
      {/* Top Header & Search */}
      <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30 border border-cyan-400/40">
              <Atom className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white tracking-tight flex items-center gap-1.5">
                <span>{t.appName}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-mono border border-cyan-500/30">
                  PRO 3D
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">{t.tagline}</p>
            </div>
          </div>

          <button
            onClick={onToggleCollapse}
            title="Collapse Sidebar"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        </div>

        {/* Search input across 3D simulations */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search 3D simulations..."
            className="w-full bg-black/50 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 transition-colors"
          />
        </div>
      </div>

      {/* Accordion List View of Experiments */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-cyan-500/20">
        {categories.map((category) => {
          const Icon = category.icon;
          const isOpen = openCategories[category.id];

          return (
            <div
              key={category.id}
              className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden transition-all"
            >
              {/* Category Header Accordion Button */}
              <button
                onClick={() => toggleCategory(category.id)}
                className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-white/10 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg bg-black/40 border border-white/10 ${category.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-200 group-hover:text-white">
                      {category.title}
                    </span>
                    <span className="ml-2 text-[10px] text-slate-400 font-mono">
                      ({category.count} labs)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${category.badgeBg}`}>
                    {category.count}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-white" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white" />
                  )}
                </div>
              </button>

              {/* Category Sub-items List */}
              {isOpen && (
                <div className="p-1.5 border-t border-white/5 space-y-1 bg-black/30">
                  {category.items.length === 0 ? (
                    <div className="text-[11px] text-slate-500 italic p-3 text-center">
                      {searchTerm.trim() ? (
                        currentLang === 'am' ? `ምንም ሙከራ አልተገኘም "${searchTerm}"` : currentLang === 'om' ? `Yaaliin hin argamne "${searchTerm}"` : `No simulations matching "${searchTerm}"`
                      ) : (
                        currentLang === 'am' ? 'ባዶ ነው (ለመጪው ሙከራዎች ዝግጁ)' : currentLang === 'om' ? 'Qophaa\'ee jira (Yaalii haaraaf)' : 'Standby for new experiments'
                      )}
                    </div>
                  ) : (
                    category.items.map((exp) => {
                      const isSelected = exp.id === selectedExpId;
                      const title = t[exp.titleKey] || exp.id.replace('-', ' ');

                      return (
                        <button
                          key={exp.id}
                          onClick={() => onSelectExperiment(exp.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-all ${
                            isSelected
                              ? `${category.bgActive} font-bold shadow-md shadow-cyan-500/10 scale-[1.01]`
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isSelected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'
                              }`}
                            />
                            <span className="truncate">{title}</span>
                          </div>

                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded text-slate-400 bg-white/5 border border-white/5 shrink-0">
                            {exp.difficulty.slice(0, 3)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Profile & Quick Action Footer */}
      <div className="p-3 border-t border-white/10 bg-slate-950/80 space-y-2 shrink-0">
        {/* Dedicated AI Chatbot Assistant Trigger Card */}
        <button
          onClick={onOpenChatbot}
          className={`w-full p-2.5 rounded-2xl border flex items-center justify-between transition-all group shadow-md ${
            isChatbotOpen
              ? 'bg-gradient-to-r from-cyan-600 via-blue-600 to-violet-600 border-cyan-400 text-white shadow-cyan-500/30'
              : 'bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/30 text-cyan-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-950/80 flex items-center justify-center text-cyan-300 group-hover:scale-110 transition-transform">
              <Bot className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-left">
              <span className="text-xs font-bold block text-white leading-none">AI Lab Tutor</span>
              <span className="text-[10px] text-cyan-300/80 font-mono">Ask Question / Help</span>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
        </button>

        {/* Quick Tools Buttons Row */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onOpenQuiz}
            className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-all text-xs font-semibold"
            title={t.quizMode}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Lab Quiz</span>
          </button>

          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border transition-all text-xs font-semibold ${
                theme === 'light'
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 hover:bg-amber-500/20'
                  : 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300 hover:bg-indigo-900/40'
              }`}
              title={theme === 'light' ? t.lightMode : t.nightMode}
            >
              {theme === 'light' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-500 animate-spin-slow" />
                  <span>{t.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span>{t.nightMode}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* User Account Settings Row */}
        <div
          onClick={onOpenAuth}
          className="flex items-center justify-between p-2.5 rounded-2xl bg-gradient-to-r from-cyan-950/50 to-slate-900 border border-cyan-500/30 hover:border-cyan-400/60 cursor-pointer transition-all group"
        >
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold text-xs border border-cyan-400/40 shadow-sm shrink-0">
              {user ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
            </div>
            <div className="truncate">
              <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                {user ? user.name : 'Sign In / Account'}
              </h4>
              <p className="text-[10px] text-slate-400 font-mono truncate">
                {user ? `${user.completedLabsCount || 3} Labs Completed` : 'Firebase Auth'}
              </p>
            </div>
          </div>

          <div className="p-1 rounded-lg bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20 shrink-0">
            <User className="w-4 h-4" />
          </div>
        </div>
      </div>
    </aside>
    </>
  );
};
