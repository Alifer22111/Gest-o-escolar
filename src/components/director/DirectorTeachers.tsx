import React, { useState } from 'react';
import { User, ClassRoom } from '../../types';
import { 
  Users, 
  Plus, 
  Trash2, 
  KeyRound, 
  LogIn, 
  Mail, 
  BookOpen, 
  School,
  Sparkles,
  Terminal,
  Cpu,
  ShieldAlert
} from 'lucide-react';

interface DirectorTeachersProps {
  teachers: User[];
  classes: ClassRoom[];
  onAddTeacher: (teacherData: {
    name: string;
    email: string;
    password: string;
    salas: string[];
    subject?: string;
  }) => Promise<void>;
  onDeleteTeacher: (id: string) => Promise<void>;
  onSimulateLoginAsTeacher: (teacher: User) => void;
}

export const DirectorTeachers: React.FC<DirectorTeachersProps> = ({
  teachers,
  classes,
  onAddTeacher,
  onDeleteTeacher,
  onSimulateLoginAsTeacher,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123');
  const [subject, setSubject] = useState('');
  const [selectedSalas, setSelectedSalas] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleToggleSala = (salaName: string) => {
    setSelectedSalas((prev) =>
      prev.includes(salaName) ? prev.filter((s) => s !== salaName) : [...prev, salaName]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddTeacher({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim() || '123',
        salas: selectedSalas,
        subject: subject.trim() || undefined,
      });

      setName('');
      setEmail('');
      setPassword('123');
      setSubject('');
      setSelectedSalas([]);
      setIsModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header telemetry card */}
      <div className="cyber-glass-card p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-zinc-100 tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-zinc-400" />
              <span>Corpo Docente & Credenciais</span>
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold uppercase">
              {teachers.length} docentes cadastrados
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            [GERENCIAMENTO DE ACESSOS, DISCIPLINAS E TURMAS ATRIBUÍDAS]
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all cursor-pointer shrink-0 shadow-lg shadow-zinc-100/10 hover:shadow-zinc-100/25"
        >
          <Plus className="w-4 h-4 text-zinc-950" />
          <span>Cadastrar Professor</span>
        </button>
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teachers.map((t) => (
          <div
            key={t.id}
            className="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-4 group"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-black text-zinc-100 text-base tracking-tight">{t.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono mt-1">
                  <Mail className="w-3.5 h-3.5 text-zinc-500" />
                  <span>{t.email}</span>
                </div>
              </div>

              <button
                onClick={() => onDeleteTeacher(t.id)}
                className="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer"
                title="Revogar acesso"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {t.subject && (
              <div className="text-xs font-mono text-zinc-300 bg-zinc-950/80 p-2.5 rounded-xl border border-zinc-800">
                <span className="text-[10px] uppercase text-zinc-500 block">Disciplina:</span>
                <span className="font-bold">{t.subject}</span>
              </div>
            )}

            <div className="space-y-1.5 font-mono text-xs">
              <span className="text-[10px] uppercase text-zinc-500 block">Turmas Vinculadas:</span>
              <div className="flex flex-wrap gap-1">
                {t.salas && t.salas.length > 0 ? (
                  t.salas.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/80 text-zinc-300 text-[10px]"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-zinc-500 text-[10px]">Todas as turmas (Geral)</span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between font-mono text-xs">
              <div className="flex items-center gap-1 text-zinc-400 text-[11px]">
                <KeyRound className="w-3.5 h-3.5 text-zinc-500" />
                <span>Senha: <strong className="text-zinc-200">{t.password || '123'}</strong></span>
              </div>

              <button
                onClick={() => onSimulateLoginAsTeacher(t)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-[11px] font-bold transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Simular Acesso</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Novo Professor */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="cyber-glass-card w-full max-w-lg rounded-2xl shadow-2xl border border-zinc-700 overflow-hidden">
            <div className="bg-zinc-900 border-b border-zinc-800 text-zinc-100 p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-zinc-400" />
                <h3 className="font-mono font-bold text-sm tracking-wider uppercase">
                  [SISTEMA // CADASTRO DE DOCENTE]
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-500 hover:text-zinc-200 font-mono text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Nome Completo do Docente *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Profa. Juliana Nogueira"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    E-mail Institucional *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="juliana.nogueira@escola.edu.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Senha Provisória
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="123"
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Disciplina / Especialidade (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: História e Geografia, Química..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Turmas Atribuídas
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl">
                  {classes.map((cls) => {
                    const isChecked = selectedSalas.includes(cls.name);
                    return (
                      <label
                        key={cls.id}
                        className={`flex items-center gap-2 p-2 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                          isChecked ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSala(cls.name)}
                          className="rounded bg-zinc-900 border-zinc-700 text-zinc-100 focus:ring-0"
                        />
                        <span className="truncate">{cls.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-mono uppercase tracking-wider text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-black uppercase tracking-wider text-zinc-950 bg-zinc-100 hover:bg-white rounded-xl shadow-lg cursor-pointer"
                >
                  Cadastrar Docente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
