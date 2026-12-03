import React, { useState } from 'react';
import { ClassRoom, Question, Answer, User } from '../../types';
import { School, Plus, Trash2, Users, Layers, Terminal, Cpu, Building2 } from 'lucide-react';

interface DirectorClassesProps {
  classes: ClassRoom[];
  questions: Question[];
  answers: Answer[];
  teachers: User[];
  onAddClass: (c: Omit<ClassRoom, 'id'>) => Promise<void>;
  onDeleteClass: (id: string) => Promise<void>;
}

export const DirectorClasses: React.FC<DirectorClassesProps> = ({
  classes,
  questions,
  answers,
  teachers,
  onAddClass,
  onDeleteClass,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [shift, setShift] = useState<'Manhã' | 'Tarde' | 'Noite' | 'Integral'>('Manhã');
  const [roomNumber, setRoomNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddClass({
        name: name.trim(),
        shift,
        roomNumber: roomNumber.trim() || undefined,
      });

      setName('');
      setShift('Manhã');
      setRoomNumber('');
      setIsModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (cls: ClassRoom) => {
    if (window.confirm(`Tem certeza que deseja remover a turma ${cls.name}?`)) {
      onDeleteClass(cls.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header telemetry card */}
      <div className="cyber-glass-card p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-zinc-100 tracking-tight flex items-center gap-2">
              <Building2 className="w-5 h-5 text-zinc-400" />
              <span>Salas & Turmas Escolares</span>
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold uppercase">
              {classes.length} unidades ativas
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            [TELEMETRIA // MAPEAMENTO DE AMBIENTES E TURMAS VINCULADAS]
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all cursor-pointer shrink-0 shadow-lg shadow-zinc-100/10 hover:shadow-zinc-100/25"
        >
          <Plus className="w-4 h-4 text-zinc-950" />
          <span>Cadastrar Nova Turma</span>
        </button>
      </div>

      {/* Grid of Classes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((cls) => {
          const assignedTeachers = teachers.filter((t) => t.salas?.includes(cls.name));
          const classAnswersCount = answers.filter((a) => a.targetClass === cls.name).length;

          return (
            <div
              key={cls.id}
              className="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-4 group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-zinc-100 text-base tracking-tight">{cls.name}</span>
                    <span className="font-mono text-[9px] font-bold px-2 py-0.5 rounded border uppercase bg-zinc-800/80 text-zinc-300 border-zinc-700">
                      {cls.shift}
                    </span>
                  </div>
                  {cls.roomNumber && (
                    <span className="font-mono text-[11px] text-zinc-400 block mt-0.5">
                      LOC: {cls.roomNumber}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleDelete(cls)}
                  className="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer"
                  title="Excluir turma"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-zinc-800/60 font-mono">
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80">
                  <span className="text-[9px] text-zinc-500 block uppercase tracking-wider">Docentes:</span>
                  <span className="font-bold text-zinc-200 text-xs">
                    {assignedTeachers.length} vinculados
                  </span>
                </div>
                <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80">
                  <span className="text-[9px] text-zinc-500 block uppercase tracking-wider">Feedbacks:</span>
                  <span className="font-bold text-zinc-100 text-xs">
                    {classAnswersCount} registrados
                  </span>
                </div>
              </div>

              {assignedTeachers.length > 0 && (
                <div className="text-[11px] text-zinc-400 pt-1">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500 block mb-1">
                    Equipe Vinculada:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {assignedTeachers.map((t) => (
                      <span
                        key={t.id}
                        className="bg-zinc-800/60 border border-zinc-700/60 text-zinc-300 px-2 py-0.5 rounded font-mono text-[10px]"
                      >
                        {t.name.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Futuristic Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="cyber-glass-card w-full max-w-md rounded-2xl shadow-2xl border border-zinc-700 overflow-hidden">
            <div className="bg-zinc-900 border-b border-zinc-800 text-zinc-100 p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-zinc-400" />
                <h3 className="font-mono font-bold text-sm tracking-wider uppercase">
                  [SISTEMA // CADASTRO DE TURMA]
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
                  Designação da Sala / Série *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 5º Ano A, 9º Ano B, 3º Médio B"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Turno Operacional
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value as 'Manhã' | 'Tarde' | 'Noite' | 'Integral')}
                  className="w-full px-3 py-2 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-zinc-500"
                >
                  <option value="Manhã">Manhã</option>
                  <option value="Tarde">Tarde</option>
                  <option value="Noite">Noite</option>
                  <option value="Integral">Integral</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Local Físico / Bloco (Opcional)
                </label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="Ex: Bloco B - Sala 12"
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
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
                  Registrar Unidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
