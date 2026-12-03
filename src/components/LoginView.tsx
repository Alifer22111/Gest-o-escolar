import React, { useState } from 'react';
import { User } from '../types';
import { 
  Building2, 
  ShieldCheck, 
  GraduationCap, 
  ArrowRight, 
  Lock, 
  Mail, 
  Database,
  Sparkles,
  Terminal,
  LogIn,
  Layers
} from 'lucide-react';
import { signInWithGoogle } from '../services/firebase';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  registeredTeachers: User[];
  onResetDB: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  registeredTeachers,
  onResetDB,
}) => {
  const [activeTab, setActiveTab] = useState<'diretor' | 'professor'>('diretor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim().toLowerCase();

    // Check Director
    if (activeTab === 'diretor') {
      if (
        (trimmedEmail === 'diretoria@escola.edu.br' || trimmedEmail === 'admin@escola.edu.br') &&
        password === '123'
      ) {
        onLoginSuccess({
          id: 'u-dir-1',
          name: 'Prof. Carlos Silva (Diretor)',
          email: 'diretoria@escola.edu.br',
          role: 'diretor',
          createdAt: new Date().toISOString(),
        });
        return;
      }
      setErrorMsg('Credenciais de diretoria incorretas. Use: diretoria@escola.edu.br / senha: 123');
      return;
    }

    // Check Teacher
    const foundTeacher = registeredTeachers.find(
      (t) => t.email.trim().toLowerCase() === trimmedEmail
    );

    if (foundTeacher) {
      if (!foundTeacher.password || foundTeacher.password === password) {
        onLoginSuccess(foundTeacher);
        return;
      }
      setErrorMsg('Senha incorreta para este docente. A senha padrão inicial é: 123');
      return;
    }

    setErrorMsg(
      'Docente não localizado. Selecione um dos professores da lista abaixo ou crie um novo na Diretoria.'
    );
  };

  const handleGoogleAuth = async () => {
    try {
      setIsGoogleLoading(true);
      setErrorMsg(null);
      const googleUser = await signInWithGoogle();
      if (googleUser) {
        const appUser: User = {
          id: `u-g-${googleUser.uid}`,
          name: googleUser.displayName || 'Gestor Google',
          email: googleUser.email || 'alifersilva0707@gmail.com',
          role: 'diretor',
          createdAt: new Date().toISOString(),
        };
        onLoginSuccess(appUser);
      }
    } catch (err: unknown) {
      console.error('Falha no login com Google:', err);
      setErrorMsg('Não foi possível autenticar com o Google no momento.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSelectQuickTeacher = (teacher: User) => {
    setEmail(teacher.email);
    setPassword(teacher.password || '123');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      {/* Title & Telemetry Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px] uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>SISTEMA INTEGRADO // BANCO DE DADOS FIRESTORE CONECTADO</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-zinc-100 tracking-tight">
          Portal de Diagnóstico Escolar
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto font-mono">
          [BANCO DE DADOS EM NUVEM // GOOGLE CLOUD FIRESTORE]
          <br />
          Formulação de diagnósticos de turmas, infraestrutura e convivência escolar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Side: Login Form */}
        <div className="md:col-span-7 cyber-glass-card rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-80" />

          {/* Google Quick Sign-In Button */}
          <div className="mb-6">
            <button
              onClick={handleGoogleAuth}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-zinc-100 hover:bg-white text-zinc-950 font-bold font-mono text-xs uppercase tracking-wider transition-all shadow-lg shadow-zinc-100/10 cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-zinc-950" />
              <span>
                {isGoogleLoading ? 'Autenticando via Google...' : 'Entrar com Conta Google (Admin)'}
              </span>
            </button>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-800" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-mono">
                <span className="bg-[#121216] px-2 text-zinc-500">ou acesse com perfil institucional</span>
              </div>
            </div>
          </div>

          {/* Role Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-zinc-950/80 rounded-2xl border border-zinc-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab('diretor');
                setEmail('diretoria@escola.edu.br');
                setPassword('123');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'diretor'
                  ? 'bg-zinc-100 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Diretoria</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('professor');
                if (registeredTeachers.length > 0) {
                  setEmail(registeredTeachers[0].email);
                  setPassword(registeredTeachers[0].password || '123');
                } else {
                  setEmail('');
                  setPassword('');
                }
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'professor'
                  ? 'bg-zinc-100 text-zinc-950 shadow-md'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Professor</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-mono">
              [ERRO]: {errorMsg}
            </div>
          )}

          <form onSubmit={handleCustomLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                E-mail Institucional
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@escola.edu.br"
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-black font-mono text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
            >
              <span>Acessar Painel</span>
              <ArrowRight className="w-4 h-4 text-zinc-950" />
            </button>
          </form>
        </div>

        {/* Right Side: Demo Credentials & Database Telemetry */}
        <div className="md:col-span-5 space-y-4">
          {/* Cloud Database Info Card */}
          <div className="cyber-glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-zinc-300" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
                Banco de Dados em Nuvem
              </h3>
            </div>
            <div className="font-mono text-[11px] text-zinc-400 space-y-1 bg-zinc-950/80 p-3 rounded-xl border border-zinc-800">
              <div className="flex justify-between">
                <span className="text-zinc-500">PROVEDOR:</span>
                <span className="text-zinc-200 font-bold">Google Cloud Firestore</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">PROJETO:</span>
                <span className="text-zinc-200">mindful-trees-ds7sz</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">STATUS:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  CONECTADO
                </span>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono">
              Todas as turmas, questionários formulados pela diretoria e respostas dos professores são persistidas no Firestore.
            </p>
          </div>

          {/* Quick Click Docentes */}
          <div className="cyber-glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-zinc-400" />
                <span>Docentes Cadastrados</span>
              </h3>
              <span className="font-mono text-[10px] text-zinc-500">
                {registeredTeachers.length} ativos
              </span>
            </div>

            <div className="space-y-2">
              {registeredTeachers.map((t) => (
                <div
                  key={t.id}
                  onClick={() => {
                    setActiveTab('professor');
                    handleSelectQuickTeacher(t);
                  }}
                  className="p-2.5 rounded-xl bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800/80 hover:border-zinc-700 cursor-pointer transition-all text-xs font-mono group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-200 group-hover:text-white">
                      {t.name}
                    </span>
                    <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300">
                      senha: {t.password || '123'}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">{t.email}</div>
                  {t.salas && t.salas.length > 0 && (
                    <div className="text-[9px] text-zinc-400 mt-1 flex flex-wrap gap-1">
                      {t.salas.map((s) => (
                        <span key={s} className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
