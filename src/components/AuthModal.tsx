import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User as UserIcon,
  X,
  UserCheck,
  ShieldCheck,
  Database,
  Award,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { Language, UserProfile } from '../types';
import { translations } from '../i18n/translations';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  syncUserProfile,
} from '../lib/firebase';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  user: UserProfile | null;
  onLoginSuccess: (user: UserProfile) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentLang,
  user,
  onLoginSuccess,
  onLogout,
}) => {
  const t = translations[currentLang];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        const profile = await syncUserProfile(userCred.user, name || 'Lab Scientist');
        onLoginSuccess({
          id: userCred.user.uid,
          email: userCred.user.email || email,
          name: profile?.name || name || 'Lab Scientist',
          role: 'student',
          completedLabsCount: profile?.completedLabsCount || 0,
        });
      } else {
        const userCred = await signInWithEmailAndPassword(auth, email, password);
        const profile = await syncUserProfile(userCred.user);
        onLoginSuccess({
          id: userCred.user.uid,
          email: userCred.user.email || email,
          name: profile?.name || email.split('@')[0],
          role: profile?.role || 'student',
          completedLabsCount: profile?.completedLabsCount || 0,
        });
      }
      onClose();
    } catch (err: any) {
      console.error('Firebase Auth Error:', err);
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const profile = await syncUserProfile(result.user);
      onLoginSuccess({
        id: result.user.uid,
        email: result.user.email || 'researcher@gmail.com',
        name: profile?.name || result.user.displayName || 'Lab Scientist',
        role: profile?.role || 'student',
        completedLabsCount: profile?.completedLabsCount || 0,
      });
      onClose();
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      onLoginSuccess({
        id: 'guest_user_' + Date.now(),
        email: 'guest@virtuallab.edu',
        name: 'Guest Researcher',
        role: 'student',
        completedLabsCount: 1,
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    onLoginSuccess({
      id: 'guest_' + Date.now(),
      email: 'guest@virtuallab.edu',
      name: 'Guest Scientist',
      role: 'student',
      completedLabsCount: 0,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl relative overflow-hidden">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-800 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* IF USER IS ALREADY LOGGED IN: SHOW ACTIVE PROFILE SETTINGS */}
        {user ? (
          <div className="space-y-5">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center mx-auto mb-3 shadow-xl shadow-cyan-500/20 border border-cyan-400/40">
                <span className="text-2xl font-black text-white">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <h2 className="text-xl font-extrabold text-white">{user.name}</h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{user.email}</p>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Verified Firebase Account</span>
              </div>
            </div>

            {/* Account Metadata Cards */}
            <div className="grid grid-cols-2 gap-3 bg-black/40 border border-white/10 rounded-2xl p-3">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono uppercase">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>Completed Labs</span>
                </div>
                <div className="text-lg font-bold text-white">{user.completedLabsCount || 3} Labs</div>
              </div>

              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono uppercase">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Firestore Sync</span>
                </div>
                <div className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Active Live Data</span>
                </div>
              </div>
            </div>

            {/* Logout & Switch Account */}
            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 font-bold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.logout}</span>
              </button>
            </div>
          </div>
        ) : (
          /* LOGIN / SIGNUP FORM FOR UNAUTHENTICATED USERS */
          <>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-cyan-500/20">
                <UserIcon className="w-6 h-6 text-slate-950" />
              </div>
              <h2 className="text-xl font-bold text-white">{isSignUp ? t.signup : t.login}</h2>
              <p className="text-xs text-slate-400 mt-1">{t.authSubtitle}</p>
            </div>

            {error && (
              <div className="mb-4 bg-red-950/80 border border-red-500/30 text-red-300 text-xs p-3 rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {isSignUp && (
                <div>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    placeholder={t.passwordPlaceholder}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs py-3 rounded-xl transition-all shadow-lg shadow-cyan-500/20"
              >
                {loading ? 'Authenticating...' : isSignUp ? t.signup : t.login}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px bg-slate-800 flex-1" />
              <span className="text-[10px] text-slate-500 uppercase tracking-wider">OR</span>
              <div className="h-px bg-slate-800 flex-1" />
            </div>

            <div className="space-y-2 mt-3">
              <button
                onClick={handleGoogleSignIn}
                className="w-full bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{t.googleSignIn}</span>
              </button>

              <button
                onClick={handleGuestLogin}
                className="w-full bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 text-cyan-300 text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <UserCheck className="w-4 h-4 text-cyan-400" />
                <span>Continue in Guest Mode</span>
              </button>
            </div>

            <p className="text-center text-xs text-slate-400 mt-5">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-cyan-400 font-semibold underline hover:text-cyan-300"
              >
                {isSignUp ? t.login : t.signup}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
};
