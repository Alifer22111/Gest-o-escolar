import React, { useState } from 'react';
import {
  ShieldCheck,
  Database,
  LogIn,
  Layers,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { firebaseMetadata, signInWithGoogle } from '../services/firebase';

interface LoginViewProps {
  dbStatus: { ok: boolean; latencyMs: number; message: string } | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ dbStatus }) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleAuth = async () => {
    try {
      setIsGoogleLoading(true);
      setErrorMsg(null);
      await signInWithGoogle();
    } catch (err: unknown) {
      console.error('Falha no login com Google:', err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível autenticar com o Google no momento.'
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      {/* Title & Telemetry Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px] uppercase tracking-wider">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              dbStatus?.ok ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span>
            {dbStatus?.ok
              ? `BANCO DE DADOS CLOUD FIRESTORE ATIVO (${dbStatus.latencyMs}ms)`
              : 'CONECTANDO AO GOOGLE CLOUD FIRESTORE...'}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-zinc-100 tracking-tight">
          Portal de Diagnóstico Escolar
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto font-mono">
          [BANCO DE DADOS EM NUVEM // GOOGLE CLOUD FIRESTORE]
          <br />
          Autentique-se com sua conta Google para acessar turmas, questionários e diagnósticos em tempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Side: Google Auth Portal */}
        <div className="md:col-span-7 cyber-glass-card rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl relative overflow-hidden space-y-6">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-80" />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-zinc-200 font-mono text-xs font-bold uppercase tracking-wider">
              <Lock className="w-4 h-4 text-zinc-400" />
              <span>Autenticação Segura Firebase Auth</span>
            </div>
            <p className="text-xs text-zinc-400 font-mono leading-relaxed">
              O acesso ao banco de dados é protegido por regras de segurança no servidor. Entre com sua conta Google verificada para sincronizar dados da Diretoria ou do Corpo Docente.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-mono">
              [ERRO]: {errorMsg}
            </div>
          )}

          <button
            onClick={handleGoogleAuth}
            disabled={isGoogleLoading}
            className="w-full flex items-center justify-center gap-3 py-4 px-5 rounded-2xl bg-zinc-100 hover:bg-white text-zinc-950 font-black font-mono text-xs uppercase tracking-wider transition-all shadow-lg shadow-zinc-100/10 cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-zinc-950" />
            <span>
              {isGoogleLoading ? 'Autenticando via Google...' : 'Entrar com Conta Google'}
            </span>
          </button>

          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-2 text-[11px] font-mono text-zinc-400">
            <div className="flex items-center gap-2 text-zinc-200 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Controle de Acesso por Perfil (RBAC)</span>
            </div>
            <p>
              • <strong className="text-zinc-200">Diretoria:</strong> Acesso administrativo completo para criar perguntas, turmas, professores e inspecionar o banco.
            </p>
            <p>
              • <strong className="text-zinc-200">Professores:</strong> Acesso às suas turmas vinculadas para responder avaliações e consultar seu histórico.
            </p>
          </div>
        </div>

        {/* Right Side: Cloud Database Telemetry & Collections */}
        <div className="md:col-span-5 space-y-4">
          <div className="cyber-glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-zinc-300" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
                Banco de Dados Provisionado
              </h3>
            </div>
            <div className="font-mono text-[11px] text-zinc-400 space-y-1.5 bg-zinc-950/80 p-3.5 rounded-xl border border-zinc-800">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">PROVEDOR:</span>
                <span className="text-zinc-200 font-bold">Google Cloud Firestore</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">PROJETO:</span>
                <span className="text-zinc-200">{firebaseMetadata.projectId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">INSTÂNCIA:</span>
                <span className="text-zinc-300 truncate max-w-[170px]" title={firebaseMetadata.databaseId}>
                  {firebaseMetadata.databaseId}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">STATUS:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  {dbStatus?.ok ? 'CONECTADO' : 'VERIFICANDO'}
                </span>
              </div>
            </div>
          </div>

          <div className="cyber-glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-400" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
                Coleções Estruturadas
              </h3>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] text-zinc-400">
              {[
                { name: '/classes', desc: 'Salas e turmas escolares' },
                { name: '/questions', desc: 'Questionários da diretoria' },
                { name: '/teachers', desc: 'Diretório de docentes' },
                { name: '/answers', desc: 'Diagnósticos enviados' },
                { name: '/users', desc: 'Perfis autenticados (PII)' },
              ].map((col) => (
                <div
                  key={col.name}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-950/60 border border-zinc-800/80"
                >
                  <span className="text-zinc-200 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    {col.name}
                  </span>
                  <span className="text-[10px] text-zinc-500">{col.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
