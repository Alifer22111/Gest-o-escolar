import React, { useState } from 'react';
import { User } from '../types';
import {
  Building2,
  LogOut,
  ShieldCheck,
  GraduationCap,
  Database,
  LogIn,
  ArrowLeft,
} from 'lucide-react';
import { firebaseMetadata, signInWithGoogle } from '../services/firebase';

interface NavbarProps {
  currentUser: User | null;
  simulatedTeacher: User | null;
  dbConnected: boolean;
  onExitSimulation: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  simulatedTeacher,
  dbConnected,
  onExitSimulation,
  onLogout,
}) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      await signInWithGoogle();
    } catch (err) {
      console.error('Falha no login com Google:', err);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const activeDisplayUser = simulatedTeacher || currentUser;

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
              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold border border-zinc-700 uppercase">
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
          <span
            className={`w-2 h-2 rounded-full ${
              dbConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          <Database className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-zinc-200 font-bold">FIRESTORE CLOUD</span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-400">{firebaseMetadata.projectId}</span>
        </div>

        {/* Right Action Icons & User Info */}
        <div className="flex items-center gap-2 sm:gap-3">
          {!activeDisplayUser ? (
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
              {simulatedTeacher && (
                <button
                  onClick={onExitSimulation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Diretoria</span>
                </button>
              )}

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono">
                {activeDisplayUser.role === 'diretor' ? (
                  <ShieldCheck className="w-4 h-4 text-zinc-200" />
                ) : (
                  <GraduationCap className="w-4 h-4 text-zinc-300" />
                )}
                <div className="text-left hidden sm:block">
                  <div className="font-bold text-zinc-100 text-[11px] leading-tight flex items-center gap-1.5">
                    <span>{activeDisplayUser.name}</span>
                    <span className="text-[9px] uppercase px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {simulatedTeacher ? 'simulação' : activeDisplayUser.role}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500">{activeDisplayUser.email}</div>
                </div>
              </div>

              <button
                onClick={onLogout}
                className="p-2 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                title="Sair da conta Google"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
