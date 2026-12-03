import React, { useState } from 'react';
import { Question, ClassRoom, QuestionType } from '../../types';
import { 
  Plus, 
  Trash2, 
  HelpCircle, 
  Filter, 
  CheckCircle2, 
  Star, 
  AlignLeft, 
  ListChecks,
  Sparkles,
  BookOpen,
  Terminal,
  Cpu
} from 'lucide-react';

interface DirectorQuestionsProps {
  questions: Question[];
  classes: ClassRoom[];
  onAddQuestion: (q: Omit<Question, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
}

export const DirectorQuestions: React.FC<DirectorQuestionsProps> = ({
  questions,
  classes,
  onAddQuestion,
  onDeleteQuestion,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterClass, setFilterClass] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Pedagógico');
  const [targetClass, setTargetClass] = useState('all');
  const [type, setType] = useState<QuestionType>('rating');
  const [optionsStr, setOptionsStr] = useState('');
  const [required, setRequired] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Categories list
  const categories = ['Pedagógico', 'Infraestrutura', 'Convivência e Disciplina', 'Recursos Didáticos', 'Geral'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const options = type === 'multiple' && optionsStr.trim()
        ? optionsStr.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

      await onAddQuestion({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        targetClass,
        type,
        options,
        required,
      });

      // Reset
      setTitle('');
      setDescription('');
      setCategory('Pedagógico');
      setTargetClass('all');
      setType('rating');
      setOptionsStr('');
      setRequired(true);
      setIsModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredQuestions = questions.filter((q) => {
    const matchClass = filterClass === 'all' || q.targetClass === 'all' || q.targetClass === filterClass;
    const matchCat = filterCategory === 'all' || q.category === filterCategory;
    return matchClass && matchCat;
  });

  return (
    <div className="space-y-6">
      {/* Action Header Card */}
      <div className="cyber-glass-card p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-zinc-100 tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-zinc-400" />
              <span>Banco de Questões Avaliativas</span>
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold uppercase">
              {questions.length} ativas
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            [TELEMETRIA // GESTÃO DE QUESTIONÁRIOS DIRECIONADOS AOS PROFESSORES]
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all cursor-pointer shrink-0 shadow-lg shadow-zinc-100/10 hover:shadow-zinc-100/25"
        >
          <Plus className="w-4 h-4 text-zinc-950" />
          <span>Nova Pergunta</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-zinc-950/80 p-3 rounded-xl border border-zinc-800 text-xs font-mono">
        <div className="flex items-center gap-1.5 text-zinc-500">
          <Filter className="w-3.5 h-3.5" />
          <span>FILTROS:</span>
        </div>

        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300 text-xs focus:outline-none focus:border-zinc-600"
        >
          <option value="all">Todas as Turmas / Gerais</option>
          {classes.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300 text-xs focus:outline-none focus:border-zinc-600"
        >
          <option value="all">Todas as Categorias</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Questions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredQuestions.map((q, idx) => (
          <div
            key={q.id}
            className="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-3 group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-zinc-500 font-bold">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300 border border-zinc-700">
                  {q.category}
                </span>
                <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                  ALVO: {q.targetClass === 'all' ? 'TODAS AS TURMAS' : q.targetClass}
                </span>
              </div>

              <button
                onClick={() => onDeleteQuestion(q.id)}
                className="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg border border-transparent hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer"
                title="Excluir pergunta"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-sm font-black text-zinc-100 tracking-tight leading-snug">
              {q.title}
            </h3>

            {q.description && (
              <p className="text-xs text-zinc-400 font-mono leading-relaxed">
                {q.description}
              </p>
            )}

            <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between text-[11px] font-mono text-zinc-500">
              <span className="flex items-center gap-1.5">
                {q.type === 'rating' && <Star className="w-3.5 h-3.5 text-zinc-300" />}
                {q.type === 'boolean' && <CheckCircle2 className="w-3.5 h-3.5 text-zinc-300" />}
                {q.type === 'text' && <AlignLeft className="w-3.5 h-3.5 text-zinc-300" />}
                {q.type === 'multiple' && <ListChecks className="w-3.5 h-3.5 text-zinc-300" />}
                <span className="uppercase">{q.type}</span>
              </span>

              <span>{q.required ? 'OBRIGATÓRIA' : 'OPCIONAL'}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Nova Pergunta */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="cyber-glass-card w-full max-w-lg rounded-2xl shadow-2xl border border-zinc-700 overflow-hidden">
            <div className="bg-zinc-900 border-b border-zinc-800 text-zinc-100 p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-zinc-400" />
                <h3 className="font-mono font-bold text-sm tracking-wider uppercase">
                  [SISTEMA // NOVA PERGUNTA AVALIATIVA]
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
                  Enunciado da Questão *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Como você avalia o ritmo de aprendizagem desta turma?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Orientações ou Instruções Complementares (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Instruções para o docente ao avaliar..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-zinc-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Alvo / Turma
                  </label>
                  <select
                    value={targetClass}
                    onChange={(e) => setTargetClass(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-zinc-500"
                  >
                    <option value="all">Todas as Turmas (Geral)</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.name}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Formato da Resposta
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-zinc-500"
                  >
                    <option value="rating">Escala de 1 a 5 Estrelas</option>
                    <option value="boolean">Sim / Não (Binário)</option>
                    <option value="text">Texto Descritivo Aberto</option>
                    <option value="multiple">Múltipla Escolha</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="requiredCheck"
                    checked={required}
                    onChange={(e) => setRequired(e.target.checked)}
                    className="rounded bg-zinc-900 border-zinc-700 text-zinc-100 focus:ring-0"
                  />
                  <label htmlFor="requiredCheck" className="text-xs font-mono text-zinc-300 cursor-pointer">
                    Resposta Obrigatória
                  </label>
                </div>
              </div>

              {type === 'multiple' && (
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Opções (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    placeholder="Excelente, Regular, Insuficiente"
                    value={optionsStr}
                    onChange={(e) => setOptionsStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              )}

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
                  Salvar Pergunta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
