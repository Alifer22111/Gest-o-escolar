import React from 'react';
import { AlertTriangle, RefreshCw, ExternalLink } from 'lucide-react';
import { firebaseMetadata } from '../services/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const isQuotaError = this.state.errorMessage.includes('Quota exceeded');
      const isFreeTierReadQuota = this.state.errorMessage.includes(
        "Quota exceeded for quota metric 'Free daily read units per project"
      );

      return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-6">
          <div className="cyber-glass-card max-w-lg w-full rounded-3xl border border-zinc-800 p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-700">
                <AlertTriangle className="w-6 h-6 text-zinc-100" />
              </div>
              <div>
                <h2 className="text-lg font-black text-zinc-100">
                  Falha de Operação no Banco de Dados
                </h2>
                <p className="text-xs font-mono text-zinc-400">
                  [FIRESTORE ERROR BOUNDARY]
                </p>
              </div>
            </div>

            {isQuotaError ? (
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-300 space-y-2">
                <p>
                  A cota diária gratuita do Firestore foi atingida. A cota é redefinida no dia seguinte.
                </p>
                {isFreeTierReadQuota && (
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseMetadata.projectId}/firestore/databases/${firebaseMetadata.databaseId}/data?openUpgradeDialog=true`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-100 underline font-bold"
                  >
                    <span>Gerenciar plano no Console Firebase</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <pre className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap break-words">
                {this.state.errorMessage}
              </pre>
            )}

            <button
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-mono text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Recarregar Aplicação</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
