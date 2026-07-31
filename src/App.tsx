import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Atom,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  Dna,
  Eye,
  FileCode,
  Flame,
  Globe,
  HelpCircle,
  Info,
  Maximize2,
  RotateCw,
  Shield,
  Sparkles,
  Sun,
  TestTube,
  Zap,
} from 'lucide-react';
import { Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { SidebarNavigation } from './components/SidebarNavigation';
import { AuthModal } from './components/AuthModal';
import { QuizModal } from './components/QuizModal';
import { AIChatbotWidget } from './components/AIChatbotWidget';

// 3D Simulations
import { PhysicsLaboratory3D } from './components/simulations/PhysicsLaboratory3D';

import { EXPERIMENTS } from './data/experimentsData';
import { translations } from './i18n/translations';
import { auth, onAuthStateChanged, syncUserProfile, saveObservation } from './lib/firebase';
import { sanitizeText } from './lib/security';
import {
  CellParams,
  CircuitParams,
  DataPoint,
  DNAParams,
  HeartParams,
  Language,
  MoleculeParams,
  OpticsParams,
  PendulumParams,
  SavedLabSession,
  SubjectCategory,
  ThermalParams,
  TitrationParams,
  UserProfile,
} from './types';

export default function App() {
  const [currentLang, setCurrentLang] = useState<Language>('en');
  const [activeSubject, setActiveSubject] = useState<SubjectCategory | 'all' | 'custom' | 'notebook'>('all');
  const [selectedExpId, setSelectedExpId] = useState<string>('standby');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 1024 : true;
  });

  // Theme Mode State (Dark/Night vs Light)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('app-theme') as 'dark' | 'light';
      if (saved) return saved;
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-mode');
      root.classList.remove('dark-mode');
    } else {
      root.classList.add('dark-mode');
      root.classList.remove('light-mode');
    }
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // 3D Viewport Controls
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [customModelUrl, setCustomModelUrl] = useState<string | undefined>(undefined);

  // User Auth State
  const [user, setUser] = useState<UserProfile | null>({
    id: 'guest_101',
    email: 'guest@virtuallab.edu',
    name: 'Lab Researcher',
    role: 'student',
    completedLabsCount: 3,
  });

  // Listen for Firebase Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await syncUserProfile(firebaseUser);
          setUser({
            id: firebaseUser.uid,
            email: firebaseUser.email || 'user@virtuallab.edu',
            name: profile?.name || firebaseUser.displayName || 'Lab Researcher',
            role: profile?.role || 'student',
            completedLabsCount: profile?.completedLabsCount || 0,
          });
        } catch (err) {
          console.warn('Auth sync profile error, falling back to local user state:', err);
          setUser({
            id: firebaseUser.uid,
            email: firebaseUser.email || 'user@virtuallab.edu',
            name: firebaseUser.displayName || 'Lab Researcher',
            role: 'student',
            completedLabsCount: 0,
          });
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Modal Visibility States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);

  // Observation Logs & Data Points
  const [savedSessions, setSavedSessions] = useState<SavedLabSession[]>([
    {
      id: 'session_1',
      experimentId: 'physics-circuit',
      experimentTitle: "Ohm's Law & Circuit Lab",
      date: '2026-07-26',
      notes: 'Verified linear relationship between Voltage V and Current I at 10 Ohms resistance.',
      snapshots: [],
      dataPoints: [],
    },
  ]);

  const [dataPoints, setDataPoints] = useState<DataPoint[]>([
    { id: 'dp_1', timestamp: '10:14:02', variableName: 'Voltage', value: 12.0, unit: 'V' },
    { id: 'dp_2', timestamp: '10:14:02', variableName: 'Current', value: 1.2, unit: 'A' },
  ]);

  // Unified state for 20 physics experiments
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [physicsParams, setPhysicsParams] = useState<any>({
    pendulumLength: 2.5,
    pendulumGravity: 9.81,
    pendulumAngle: 30,
    circuitVoltage: 12.0,
    circuitResistance: 10,
    circuitSwitchClosed: true,
    buoyancyDensity: 1000,
    buoyancyObjectDensity: 500,
    prismAngle: 45,
    freefallHeight: 50,
    freefallGravity: 9.81,
    freefallAirResistance: true,
    pulleyCartMass: 5.0,
    pulleyHangingMass: 2.0,
    pulleyFriction: 0.1,
    hookesK: 50,
    hookesMass: 2.0,
    hookesX0: 1.5,
    capacitorDistance: 0.02,
    capacitorVoltage: 100,
    lensFocalLength: 15,
    lensObjectDistance: 30,
    slitDistance: 0.05,
    slitWavelength: 650,
    projectileAngle: 45,
    projectileVelocity: 20,
    projectileGravity: 9.81,
    gasTemperature: 300,
    gasVolume: 10,
    dopplerSourceSpeed: 30,
    dopplerSoundSpeed: 343,
    bernoulliVelocity1: 2.0,
    photoelectricFrequency: 6.0e14,
    photoelectricIntensity: 50,
    photoelectricWorkFunction: 2.3,
    centripetalOmega: 5,
    centripetalRadius: 1.5,
    inductionVelocity: 1.0,
  });

  const t = translations[currentLang];

  // Record Current Data Point
  const handleRecordDataPoint = () => {
    let newDp: DataPoint | null = null;
    const p = physicsParams;
    if (selectedExpId === 'physics-circuit') {
      const current = ((p.circuitVoltage ?? 12.0) / (p.circuitResistance ?? 10)).toFixed(2);
      newDp = {
        id: 'dp_' + Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        variableName: currentLang === 'am' ? 'ካረንት (I)' : currentLang === 'om' ? 'Dhangala\'aa (I)' : 'Current (I)',
        value: parseFloat(current),
        unit: 'A',
      };
    } else if (selectedExpId === 'physics-pendulum') {
      const T = (2 * Math.PI * Math.sqrt((p.pendulumLength ?? 2.5) / (p.pendulumGravity ?? 9.81))).toFixed(2);
      newDp = {
        id: 'dp_' + Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        variableName: currentLang === 'am' ? 'ጊዜ (T)' : currentLang === 'om' ? 'Yeroo (T)' : 'Period (T)',
        value: parseFloat(T),
        unit: 's',
      };
    } else {
      newDp = {
        id: 'dp_' + Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        variableName: 'Value',
        value: 1.0,
        unit: 'units',
      };
    }

    if (newDp) {
      setDataPoints((prev) => [newDp!, ...prev]);
    }
  };

  const handleCaptureSnapshot = async () => {
    const activeExp = EXPERIMENTS.find((e) => e.id === selectedExpId);
    const newSession: SavedLabSession = {
      id: 'session_' + Date.now(),
      experimentId: selectedExpId,
      experimentTitle: activeExp ? (t[activeExp.titleKey] || activeExp.id) : '3D Lab',
      date: new Date().toISOString().split('T')[0],
      notes: `Recorded 3D snapshot observations for ${activeExp?.id}`,
      snapshots: [],
      dataPoints: [...dataPoints],
    };
    setSavedSessions((prev) => [newSession, ...prev]);

    if (user && user.id && !user.id.startsWith('guest')) {
      await saveObservation(user.id, selectedExpId, dataPoints, newSession.notes);
    }
  };

  const handleAddNote = async (noteText: string) => {
    const cleanNote = sanitizeText(noteText);
    const activeExp = EXPERIMENTS.find((e) => e.id === selectedExpId);
    const newSession: SavedLabSession = {
      id: 'session_' + Date.now(),
      experimentId: selectedExpId,
      experimentTitle: activeExp ? (t[activeExp.titleKey] || activeExp.id) : '3D Lab',
      date: new Date().toISOString().split('T')[0],
      notes: cleanNote,
      snapshots: [],
      dataPoints: [],
    };
    setSavedSessions((prev) => [newSession, ...prev]);

    if (user && user.id && !user.id.startsWith('guest')) {
      await saveObservation(user.id, selectedExpId, {}, cleanNote);
    }
  };

  const currentExp = EXPERIMENTS.find((e) => e.id === selectedExpId) || {
    id: 'standby',
    category: 'physics' as const,
    titleKey: 'standbyTitle',
    descriptionKey: 'standbyDesc',
    iconName: 'Atom',
    difficulty: 'Beginner',
    durationMinutes: 0
  };

  return (
    <div className="flex h-screen w-screen bg-[#05070a] text-slate-100 font-sans selection:bg-cyan-500/30 overflow-hidden relative">
      {/* Background Mesh Gradients */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/15 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/15 rounded-full blur-[150px] pointer-events-none z-0" />

      {/* LEFT SIDEBAR NAVIGATION: Accordion Menu (Physics, Chemistry, Biology) */}
      <SidebarNavigation
        experiments={EXPERIMENTS}
        selectedExpId={selectedExpId}
        onSelectExperiment={(id) => {
          setSelectedExpId(id);
          setCustomModelUrl(undefined);
        }}
        currentLang={currentLang}
        onLanguageChange={setCurrentLang}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenQuiz={() => setIsQuizOpen(true)}
        onOpenNotebook={() => {}}
        onOpenUploader={() => {}}
        onOpenChatbot={() => setIsChatbotOpen(!isChatbotOpen)}
        isChatbotOpen={isChatbotOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* RIGHT MAIN VIEWPORT: Dedicated strictly to interactive 3D Experiment Stage */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto z-10 relative scrollbar-thin scrollbar-thumb-white/10">
        {/* Top Header Bar */}
        <Header
          currentLang={currentLang}
          onLanguageChange={setCurrentLang}
          activeSubject={activeSubject === 'notebook' ? 'all' : activeSubject}
          onSubjectChange={(sub) => {
            setActiveSubject(sub === 'notebook' ? 'all' : sub);
          }}
          user={user}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={() => setUser(null)}
          onOpenQuiz={() => setIsQuizOpen(true)}
          onOpenUploader={() => {}}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isSidebarCollapsed={isSidebarCollapsed}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {/* Full 3D Stage & Control Panel Area */}
        <main className="flex-1 p-4 lg:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 3D Canvas Stage Container (Takes 8 Cols) */}
            <div className="lg:col-span-8 bg-slate-900/40 border border-white/10 rounded-3xl p-3 relative shadow-2xl backdrop-blur-md flex flex-col min-h-[500px]">
              {/* Viewport Overlay Info & Controls */}
              <div className="absolute top-6 left-6 right-6 z-10 flex items-center justify-between pointer-events-none">
                <div className="bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10 text-xs text-cyan-400 font-bold flex items-center gap-2 pointer-events-auto shadow-xl">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span>{customModelUrl ? 'Custom 3D Model' : t[currentExp.titleKey]}</span>
                </div>

                <div className="flex items-center gap-2 pointer-events-auto">
                  <div className="px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono text-slate-400 hidden sm:block shadow-md">
                    FPS: 144.0 • WebGL
                  </div>
                  <button
                    onClick={() => setWireframe(!wireframe)}
                    className={`p-2 rounded-xl backdrop-blur-md border text-xs transition-all ${
                      wireframe
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'bg-black/60 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                    title={t.wireframe}
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setAutoRotate(!autoRotate)}
                    className={`p-2 rounded-xl backdrop-blur-md border text-xs transition-all ${
                      autoRotate
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'bg-black/60 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                    title={t.autoRotate}
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Interactive 3D Canvas Stage */}
              <div className="w-full h-[500px] lg:h-[580px] rounded-2xl overflow-hidden bg-black/90 border border-white/5 relative flex items-center justify-center">
                <PhysicsLaboratory3D
                  experimentId={selectedExpId}
                  physicsParams={physicsParams}
                  isPlaying={isPlaying}
                  wireframe={wireframe}
                  autoRotate={autoRotate}
                  currentLang={currentLang}
                />
              </div>
            </div>

            {/* Parameter & Variable Control Panel Drawer (Takes 4 Cols) */}
            <div className="lg:col-span-4">
              <ControlPanel
                currentLang={currentLang}
                experimentId={selectedExpId}
                physicsParams={physicsParams}
                setPhysicsParams={setPhysicsParams}
                onCaptureSnapshot={handleCaptureSnapshot}
                onRecordDataPoint={handleRecordDataPoint}
                onReset={() => {
                  setPhysicsParams({
                    pendulumLength: 2.5,
                    pendulumGravity: 9.81,
                    pendulumAngle: 30,
                    circuitVoltage: 12.0,
                    circuitResistance: 10,
                    circuitSwitchClosed: true,
                    buoyancyDensity: 1000,
                    buoyancyObjectDensity: 500,
                    prismAngle: 45,
                    freefallHeight: 50,
                    freefallGravity: 9.81,
                    freefallAirResistance: true,
                    pulleyCartMass: 5.0,
                    pulleyHangingMass: 2.0,
                    pulleyFriction: 0.1,
                    hookesK: 50,
                    hookesMass: 2.0,
                    hookesX0: 1.5,
                    capacitorDistance: 0.02,
                    capacitorVoltage: 100,
                    lensFocalLength: 15,
                    lensObjectDistance: 30,
                    slitDistance: 0.05,
                    slitWavelength: 650,
                    projectileAngle: 45,
                    projectileVelocity: 20,
                    projectileGravity: 9.81,
                    gasTemperature: 300,
                    gasVolume: 10,
                    dopplerSourceSpeed: 30,
                    dopplerSoundSpeed: 343,
                    bernoulliVelocity1: 2.0,
                    photoelectricFrequency: 6.0e14,
                    photoelectricIntensity: 50,
                    photoelectricWorkFunction: 2.3,
                    centripetalOmega: 5,
                    centripetalRadius: 1.5,
                    inductionVelocity: 1.0,
                  });
                }}
              />
            </div>
          </div>

          {/* Scientific Theory & Lab Safety Overview */}
          <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-6 backdrop-blur-md grid grid-cols-1 md:grid-cols-2 gap-6 shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
                <Info className="w-4 h-4" />
                <span>{t.theory}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedExpId.startsWith('chem-') &&
                  `Chemical reactions govern molecular interactions, bond energetic changes, and stoichiometric ratios. Adjust parameters to observe kinetic shifts, color changes, and particle phase transitions.`}
                {selectedExpId.startsWith('bio-') &&
                  `Biological systems demonstrate self-regulating organic mechanisms, cellular organelle specialization, and genetic expression. Interact with controls to analyze structural functions and biochemical cycles.`}
                {selectedExpId.startsWith('physics-') &&
                  `Physical laws govern forces, electromagnetic waves, thermodynamic energy transfers, and kinetic dynamics. Manipulate parameters to observe real-time vector forces and equilibrium state updates.`}
                {!selectedExpId.startsWith('chem-') && !selectedExpId.startsWith('bio-') && !selectedExpId.startsWith('physics-') &&
                  'Explore the interactive 3D virtual science laboratory to observe real-time variable parameters and scientific principles.'}
              </p>
            </div>

            <div className="space-y-3 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                <Shield className="w-4 h-4" />
                <span>{t.safety}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Always wear safety goggles and gloves when handling chemicals.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Verify voltage ratings before closing high-power circuit switches.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ensure proper ventilation during exothermic gas reactions.</span>
                </li>
              </ul>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="h-9 border-t border-white/5 bg-black/40 px-6 flex items-center justify-between shrink-0 text-[10px] text-slate-500 font-mono">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              WEBGL 3D ENGINE ACTIVE
            </span>
            <span className="hidden sm:inline text-slate-500">LAB SESSION: ACTIVE</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-500">3D VIRTUAL LAB v3.0</span>
            <span className="text-slate-400 font-bold uppercase tracking-wider hidden md:inline">Collapsible Sidebar Layout</span>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentLang={currentLang}
        user={user}
        onLoginSuccess={(u) => setUser(u)}
        onLogout={() => setUser(null)}
      />

      <QuizModal
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        currentLang={currentLang}
        experimentId={selectedExpId}
      />

      {/* Multilingual AI Chatbot Assistant Drawer */}
      <AIChatbotWidget
        currentLang={currentLang}
        experimentId={selectedExpId}
        experimentTitle={t[currentExp.titleKey] || currentExp.id}
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
        isSidebarCollapsed={isSidebarCollapsed}
      />
    </div>
  );
}
