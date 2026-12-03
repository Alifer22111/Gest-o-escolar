import React, { useState } from 'react';
import { Answer, ClassRoom, Question, TeacherRecord } from '../../types';
import { firebaseMetadata, testConnection } from '../../services/firebase';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  Download,
  RotateCcw,
  Server,
  Layers,
  Activity,
  FileJson,
  ShieldCheck,
} from 'lucide-react';

interface DirectorDatabaseProps {
  classes: ClassRoom[];
  questions: Question[];
  teachers: TeacherRecord[];
  answers: Answer[];
  onSeedDatabase: () => Promise<void>;
  onResetDatabase: () => Promise<void>;
}

type CollectionTab = 'classes' | 'questions' | 'teachers' | 'answers';

export const DirectorDatabase: React.FC<DirectorDatabaseProps> = ({
  classes,
  questions,
  teachers,
  answers,
  onSeedDatabase,
  onResetDatabase,
}) => {
  const [activeCollection, setActiveCollection] = useState<CollectionTab>('classes');
  const [connResult, setConnResult] = useState<{
    ok: boolean;
    latencyMs: number;
    message: string;
  } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const res = await testConnection();
      setConnResult(res);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSeed = async () => {
    setIsProcessing(true);
    try {
      await onSeedDatabase();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = async () => {
    setIsProcessing(true);
    try {
      await onResetDatabase();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      projectId: firebaseMetadata.projectId,
      databaseId: firebaseMetadata.databaseId,
      collections: {
        classes,
        questions,
        teachers,
        answers,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `firestore-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentRecords =
    activeCollection === 'classes'
      ? classes
      : activeCollection === 'questions'
      ? questions
      : activeCollection === 'teachers'
      ? teachers
      : answers;

  const totalDocs = classes.length + questions.length + teachers.length + answers.length;

  return (
    <div className="space-y-6">
      {/* Database Header & Actions */}
      <div className="cyber-glass-card p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-black text-zinc-100 tracking-tight flex items-center gap-2">
              <Database className="w-5 h-5 text-zinc-300" />
              <span>Banco de Dados Cloud Firestore</span>
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 font-bold uppercase flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ONLINE • {totalDocs} DOCUMENTOS
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            [PROJETO: {firebaseMetadata.projectId} // DB: {firebaseMetadata.databaseId}]
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleTestConnection}
            disabled={isTesting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-mono font-bold transition-all cursor-pointer"
          >
            <Activity className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
            <span>{isTesting ? 'Testando...' : 'Testar Conexão'}</span>
          </button>

          <button
            onClick={handleSeed}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-mono font-bold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
            <span>Popular Coleções Vazias</span>
          </button>

          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-mono font-black transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON</span>
          </button>

          <button
            onClick={handleReset}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800 text-xs font-mono transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resetar Padrão</span>
          </button>
        </div>
      </div>

      {/* Connection Diagnostic Banner */}
      {connResult && (
        <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-700 flex items-center justify-between gap-4 font-mono text-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className={`w-4 h-4 ${connResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}
            />
            <span className="text-zinc-100 font-bold">{connResult.message}</span>
          </div>
          <span className="text-zinc-400">Latência: {connResult.latencyMs} ms</span>
        </div>
      )}

      {/* Collection Cards Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { key: 'classes' as const, label: '/classes', desc: 'Turmas & Salas', count: classes.length },
          { key: 'questions' as const, label: '/questions', desc: 'Questões Ativas', count: questions.length },
          { key: 'teachers' as const, label: '/teachers', desc: 'Corpo Docente', count: teachers.length },
          { key: 'answers' as const, label: '/answers', desc: 'Respostas & Logs', count: answers.length },
        ].map((col) => {
          const isSelected = activeCollection === col.key;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => setActiveCollection(col.key)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg'
                  : 'cyber-glass-card border-zinc-800 text-zinc-200 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-black">{col.label}</span>
                <Layers className="w-4 h-4 opacity-70" />
              </div>
              <div className="text-2xl font-mono font-black mt-2">{col.count}</div>
              <div
                className={`text-[10px] font-mono uppercase mt-1 ${
                  isSelected ? 'text-zinc-700' : 'text-zinc-500'
                }`}
              >
                {col.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Collection Inspector */}
      <div className="cyber-glass-card rounded-2xl border border-zinc-800 overflow-hidden">
        <div className="px-5 py-3.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between font-mono text-xs">
          <div className="flex items-center gap-2 text-zinc-200 font-bold">
            <FileJson className="w-4 h-4 text-zinc-400" />
            <span>Inspetor em Tempo Real: /{activeCollection}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Regras de Segurança Ativas</span>
          </div>
        </div>

        <div className="p-5 max-h-[420px] overflow-y-auto bg-zinc-950/80">
          {currentRecords.length === 0 ? (
            <div className="py-10 text-center font-mono text-xs text-zinc-500">
              Coleção /{activeCollection} sem registros ativos no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {currentRecords.map((record) => (
                <div
                  key={record.id}
                  className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/90 font-mono text-[11px]"
                >
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-800/80">
                    <span className="text-zinc-100 font-bold flex items-center gap-1.5">
                      <Server className="w-3 h-3 text-zinc-400" />
                      doc/{activeCollection}/{record.id}
                    </span>
                    <span className="text-[10px] text-zinc-500">Firestore Document</span>
                  </div>
                  <pre className="text-zinc-300 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                    {JSON.stringify(record, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
