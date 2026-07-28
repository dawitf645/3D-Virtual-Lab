import React, { useState } from 'react';
import {
  Activity,
  Atom,
  ChevronDown,
  Dna,
  Filter,
  Grid,
  List,
  Search,
  Sparkles,
  TestTube,
  Zap,
} from 'lucide-react';
import { Experiment, Language, SubjectCategory } from '../types';
import { translations } from '../i18n/translations';

interface Props {
  experiments: Experiment[];
  selectedExpId: string;
  onSelectExperiment: (id: string) => void;
  activeSubject: SubjectCategory | 'all' | 'custom' | 'notebook';
  onSubjectChange: (sub: SubjectCategory | 'all' | 'custom' | 'notebook') => void;
  currentLang: Language;
}

export const ExperimentCatalog: React.FC<Props> = ({
  experiments,
  selectedExpId,
  onSelectExperiment,
  activeSubject,
  onSubjectChange,
  currentLang,
}) => {
  const t = translations[currentLang];
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'dropdown' | 'carousel'>('carousel');

  // Filter experiments based on subject tab and search term
  const filtered = experiments.filter((exp) => {
    const matchesSubject = activeSubject === 'all' || exp.category === activeSubject;
    const title = t[exp.titleKey] || exp.id;
    const desc = t[exp.descriptionKey] || '';
    const matchesSearch =
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exp.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  const selectedExp = experiments.find((e) => e.id === selectedExpId) || experiments[0];

  const getSubjectBadge = (cat: string) => {
    switch (cat) {
      case 'physics':
        return { label: t.physics, bg: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30', icon: Zap };
      case 'chemistry':
        return { label: t.chemistry, bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', icon: TestTube };
      case 'biology':
        return { label: t.biology, bg: 'bg-violet-500/20 text-violet-400 border-violet-500/30', icon: Dna };
      default:
        return { label: cat, bg: 'bg-slate-500/20 text-slate-300 border-slate-500/30', icon: Atom };
    }
  };

  return (
    <div className="w-full bg-slate-900/60 border border-white/10 rounded-3xl p-4 lg:p-6 backdrop-blur-xl shadow-2xl space-y-4">
      {/* Top Header Controls: Search + Dropdown + View Toggles */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Subject Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => onSubjectChange('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeSubject === 'all'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-900/40 border border-cyan-400/40'
                : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5'
            }`}
          >
            {t.allSubjects} ({experiments.length})
          </button>
          <button
            onClick={() => onSubjectChange('physics')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeSubject === 'physics'
                ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/50 shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t.physics} (30)</span>
          </button>
          <button
            onClick={() => onSubjectChange('chemistry')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeSubject === 'chemistry'
                ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/50 shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5'
            }`}
          >
            <TestTube className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.chemistry} (30)</span>
          </button>
          <button
            onClick={() => onSubjectChange('biology')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeSubject === 'biology'
                ? 'bg-violet-500/30 text-violet-300 border border-violet-400/50 shadow-md'
                : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5'
            }`}
          >
            <Dna className="w-3.5 h-3.5 text-violet-400" />
            <span>{t.biology} (30)</span>
          </button>
        </div>

        {/* Search Input & Interactive Dropdown Quick Selector */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Quick Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search 90+ 3D experiments..."
              className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          {/* Interactive Experiment Select Dropdown Menu */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 bg-gradient-to-r from-cyan-950 to-slate-900 border border-cyan-500/50 text-cyan-300 text-xs px-3.5 py-1.5 rounded-xl hover:border-cyan-400 shadow-lg transition-all font-semibold max-w-[200px] truncate"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 animate-pulse" />
              <span className="truncate">{t[selectedExp.titleKey] || selectedExp.id}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-cyan-400 shrink-0 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 max-h-80 overflow-y-auto bg-slate-950 border border-cyan-500/40 rounded-2xl shadow-2xl p-2 z-50 backdrop-blur-2xl scrollbar-thin scrollbar-thumb-cyan-500/30">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-mono px-3 py-1.5 border-b border-white/10">
                  Select Experiment ({filtered.length} Options)
                </div>
                {filtered.map((exp) => {
                  const badge = getSubjectBadge(exp.category);
                  const Icon = badge.icon;
                  const isSelected = exp.id === selectedExpId;
                  return (
                    <button
                      key={exp.id}
                      onClick={() => {
                        onSelectExperiment(exp.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-all my-0.5 ${
                        isSelected
                          ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Icon className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                        <span className="truncate">{t[exp.titleKey] || exp.id}</span>
                      </div>
                      <span className={`text-[9px] px-2 py-0.5 rounded-md uppercase font-mono border shrink-0 ${badge.bg}`}>
                        {exp.category.slice(0, 4)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Horizontal Carousel or Grid Catalog of Experiments */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
        {filtered.slice(0, 12).map((exp) => {
          const isSelected = exp.id === selectedExpId;
          const badge = getSubjectBadge(exp.category);
          const Icon = badge.icon;

          return (
            <button
              key={exp.id}
              onClick={() => onSelectExperiment(exp.id)}
              className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between h-28 group ${
                isSelected
                  ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.25)] text-white scale-[1.02]'
                  : 'bg-black/30 border-white/10 hover:border-white/30 hover:bg-white/5 text-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                    isSelected ? 'bg-cyan-400 text-slate-950 font-bold shadow-md shadow-cyan-400/40' : 'bg-white/10 text-slate-300 group-hover:text-cyan-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border uppercase ${badge.bg}`}>
                  {exp.difficulty.slice(0, 3)}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold leading-tight line-clamp-2 text-slate-100 group-hover:text-cyan-300 transition-colors">
                  {t[exp.titleKey] || exp.id.replace('-', ' ')}
                </h4>
                <p className="text-[10px] text-slate-400 font-mono mt-1">3D Lab • {exp.durationMinutes}m</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
