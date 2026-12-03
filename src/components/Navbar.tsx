import React, { useState } from 'react';
import { User } from '../types';
import { 
  Building2, 
  LogOut, 
  RotateCcw, 
  ShieldCheck, 
  GraduationCap, 
  Database, 
  Sparkles,
  Terminal,
  Cpu,
  LogIn
} from 'lucide-react';
import { signInWithGoogle } from '../services/firebase';

interface NavbarProps {
  currentUser: User | null;
  onLogout: () => void;
  onResetDB: () => void;
  onSwitchUserPrompt: () => void;
  onGoogleLoginSuccess?: (user: User) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  onResetDB,
  onSwitchUserPrompt,
  onGoogleLoginSuccess,
}) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      const googleUser = await signInWithGoogle();
      if (googleUser && onGoogleLoginSuccess) {
        const appUser: User = {
          id: `u-g-${googleUser.uid}`,
          name: googleUser.displayName || 'Gestor Google',
          email: googleUser.email || 'alifersilva0707@gmail.com',
          role: 'diretor', // Grants direct access to director dashboard
          createdAt: new Date().toISOString(),
        };
        onGoogleLoginSuccess(appUser);
      }
    } catch (err) {
      console.error('Falha no login com Google:', err);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#09090b]/85 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-100 shadow-md">
            <Building2 className="w-5 h-5 text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-black tracking-widest text-zinc-100 uppercase">
                PORTAL ESCOLAR
              </span>
              <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300 font-bold border border-zinc-700 uppercase">
                v2.0 HUD
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-mono hidden sm:block">
              DIAGNÓSTICO PEDAGÓGICO & INFRAESTRUTURA
            </p>
          </div>
        </div>

        {/* Center: Cloud Firestore Status Indicator */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-950/80 border border-zinc-800 text-[10px] font-mono text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <Database className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-zinc-200 font-bold">FIRESTORE CLOUD</span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-400">mindful-trees-ds7sz</span>
        </div>

        {/* Right Action Icons & User Info */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Google Auth button if not logged in or want to connect with Google */}
          {!currentUser ? (
            <button
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-mono font-bold transition-all shadow-md cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-zinc-950" />
              <span>{isGoogleLoading ? 'Autenticando...' : 'Entrar com Google'}</span>
            </button>
          ) : (
            <>
              {/* User badge */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono">
                {currentUser.role === 'diretor' ? (
                  <ShieldCheck className="w-4 h-4 text-zinc-200" />
                ) : (
                  <GraduationCap className="w-4 h-4 text-zinc-300" />
                )}
                <div className="text-left hidden sm:block">
                  <div className="font-bold text-zinc-100 text-[11px] leading-tight flex items-center gap-1.5">
                    <span>{currentUser.name}</span>
                    <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500">{currentUser.email}</div>
                </div>
              </div>

              {/* Quick Switch */}
              <button
                onClick={onSwitchUserPrompt}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
                title="Trocar de usuário"
              >
                <span>Alternar Conta</span>
              </button>

              {/* Logout */}
              <button
                onClick={onLogout}
                className="p-2 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                title="Sair da sessão"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Reset / Reindex DB Button */}
          <button
            onClick={onResetDB}
            className="p-2 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Restaurar banco com dados padrão"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
