import React, { useState } from 'react';
import { Atom, BookOpen, ChevronDown, Dna, FileCode, Globe, LogIn, LogOut, Menu, Moon, Sparkles, Sun, User, Zap } from 'lucide-react';
import { Language, SubjectCategory, UserProfile } from '../types';
import { translations } from '../i18n/translations';

interface Props {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  activeSubject: SubjectCategory | 'all' | 'custom' | 'notebook';
  onSubjectChange: (sub: SubjectCategory | 'all' | 'custom' | 'notebook') => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenQuiz: () => void;
  onOpenUploader: () => void;
  onToggleSidebar?: () => void;
  isSidebarCollapsed?: boolean;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export const Header: React.FC<Props> = ({
  currentLang,
  onLanguageChange,
  activeSubject,
  onSubjectChange,
  user,
  onOpenAuth,
  onLogout,
  onOpenQuiz,
  onOpenUploader,
  onToggleSidebar,
  isSidebarCollapsed,
  theme = 'dark',
  onToggleTheme,
}) => {
  const t = translations[currentLang];
  const [isLangOpen, setIsLangOpen] = useState(false);

  const getLangName = (lang: Language) => {
    if (lang === 'am') return 'አማርኛ';
    if (lang === 'om') return 'Afaan Oromoo';
    return 'English';
  };

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between shrink-0">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3">
        {/* Left Side: Sidebar Menu Toggle + Brand Logo */}
        <div className="flex items-center gap-2.5">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-all shadow-md active:scale-95"
              title="Toggle Experiments Menu"
            >
              <Menu className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline font-mono">
                {isSidebarCollapsed ? 'Show Menu' : 'Hide Menu'}
              </span>
            </button>
          )}

          <div
            onClick={() => onSubjectChange('all')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(34,211,238,0.4)] border border-cyan-300/30 group-hover:scale-105 transition-transform">
              <Atom className="w-5 h-5 text-white animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-sm sm:text-lg font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-100 to-cyan-400">
                3D VIRTUAL <span className="text-cyan-400 font-black">LAB</span>
              </h1>
            </div>
          </div>
        </div>

        {/* Subject Navigation - Focused Indicator */}
        <div className="hidden md:flex items-center gap-2 bg-cyan-500/5 px-4 py-1.5 rounded-full border border-cyan-500/20 backdrop-blur-md">
          <Zap className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="text-xs font-semibold text-cyan-300 font-mono tracking-wide">
            {t.physics} / ፊዚክስ
          </span>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Day / Night Theme Mode Toggle */}
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-md backdrop-blur-md ${
                theme === 'light'
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 hover:bg-amber-500/20'
                  : 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300 hover:bg-indigo-900/40'
              }`}
              title={theme === 'light' ? t.lightMode : t.nightMode}
            >
              {theme === 'light' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500 animate-spin-slow" />
                  <span className="hidden sm:inline">{t.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden sm:inline">{t.nightMode}</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={onOpenQuiz}
            className="flex items-center gap-1.5 bg-gradient-to-r from-violet-600/80 to-indigo-600/80 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg border border-white/10 shadow-lg shadow-violet-900/30 transition-all backdrop-blur-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">{t.quizMode}</span>
          </button>

          {/* Interactive Language Switcher */}
          <div className="relative">
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="flex items-center gap-1.5 bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 text-xs px-3 py-1.5 rounded-lg hover:bg-cyan-900/40 transition-colors backdrop-blur-md shadow-md"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">{getLangName(currentLang)}</span>
              <ChevronDown className={`w-3 h-3 text-cyan-400 transition-transform ${isLangOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLangOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-slate-900 border border-cyan-500/30 rounded-xl shadow-2xl p-1.5 z-50 backdrop-blur-xl">
                <button
                  onClick={() => {
                    onLanguageChange('en');
                    setIsLangOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    currentLang === 'en' ? 'bg-cyan-500/20 text-cyan-300 font-semibold' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>English</span>
                  <span className="text-[10px] text-cyan-400 font-mono font-bold">EN</span>
                </button>

                <button
                  onClick={() => {
                    onLanguageChange('am');
                    setIsLangOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    currentLang === 'am' ? 'bg-cyan-500/20 text-cyan-300 font-semibold' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>አማርኛ</span>
                  <span className="text-[10px] text-cyan-400 font-mono font-bold">AM</span>
                </button>

                <button
                  onClick={() => {
                    onLanguageChange('om');
                    setIsLangOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    currentLang === 'om' ? 'bg-cyan-500/20 text-cyan-300 font-semibold' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>Afaan Oromoo</span>
                  <span className="text-[10px] text-cyan-400 font-mono font-bold">OM</span>
                </button>
              </div>
            )}
          </div>

          {/* User Profile / Auth Button */}
          {user ? (
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 pl-2.5 pr-1.5 py-1 rounded-lg backdrop-blur-md">
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-5 h-5 rounded-md bg-cyan-500/30 text-cyan-300 flex items-center justify-center font-bold text-xs border border-cyan-400/40">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs text-slate-200 font-medium hidden sm:inline max-w-[90px] truncate">
                  {user.name}
                </span>
              </button>
              <button
                onClick={onLogout}
                title={t.logout}
                className="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-white/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs px-4 py-1.5 rounded-lg shadow-lg shadow-cyan-900/30 transition-all border border-cyan-400/30"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t.login}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
