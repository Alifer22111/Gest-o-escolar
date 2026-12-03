import React, { useState, useMemo } from 'react';
import { Answer, Question, User, ClassRoom } from '../../types';
import { 
  Filter, 
  Download, 
  Search, 
  Star, 
  CheckCircle2, 
  AlignLeft, 
  UserCheck, 
  School, 
  Calendar,
  Sparkles,
  Printer,
  Terminal,
  Cpu,
  Mail,
  Layers
} from 'lucide-react';

interface DirectorAnswersProps {
  answers: Answer[];
  questions: Question[];
  teachers: User[];
  classes: ClassRoom[];
}

export const DirectorAnswers: React.FC<DirectorAnswersProps> = ({
  answers,
  questions,
  teachers,
  classes,
}) => {
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredAnswers = useMemo(() => {
    return answers.filter((a) => {
      const matchClass = selectedClass === 'all' || a.targetClass === selectedClass;
      const matchTeacher = selectedTeacher === 'all' || a.teacherId === selectedTeacher || a.teacherEmail === selectedTeacher;
      const matchCat = selectedCategory === 'all' || a.questionCategory === selectedCategory;
      const matchSearch =
        searchTerm.trim() === '' ||
        a.questionTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.teacherName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.teacherEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(a.value).toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.comment && a.comment.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchClass && matchTeacher && matchCat && matchSearch;
    });
  }, [answers, selectedClass, selectedTeacher, selectedCategory, searchTerm]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    answers.forEach((a) => {
      if (a.questionCategory) set.add(a.questionCategory);
    });
    return Array.from(set);
  }, [answers]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header telemetry card */}
      <div className="cyber-glass-card p-5 sm:p-6 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-zinc-100 tracking-tight flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-zinc-400" />
              <span>Respostas & Diagnósticos dos Professores</span>
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold uppercase">
              {filteredAnswers.length} registros
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            [IDENTIFICAÇÃO DE AUTORIA: CADA RESPOSTA REGISTRA NOME E GMAIL DO DOCENTE]
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-zinc-300" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      {/* Futuristic Filters Matrix */}
      <div className="cyber-glass-card p-4 rounded-2xl border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        <div>
          <label className="block text-[10px] uppercase text-zinc-500 mb-1">Filtrar por Turma:</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200 focus:outline-none focus:border-zinc-600"
          >
            <option value="all">Todas as Turmas ({classes.length})</option>
            {classes.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase text-zinc-500 mb-1">Filtrar por Professor:</label>
          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200 focus:outline-none focus:border-zinc-600"
          >
            <option value="all">Todos os Professores ({teachers.length})</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase text-zinc-500 mb-1">Categoria:</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200 focus:outline-none focus:border-zinc-600"
          >
            <option value="all">Todas as Categorias</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase text-zinc-500 mb-1">Busca Textual:</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar termo ou docente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>
        </div>
      </div>

      {/* Answers Feed */}
      {filteredAnswers.length === 0 ? (
        <div className="cyber-glass-card rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
          <AlignLeft className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-zinc-300">Nenhum feedback encontrado</h3>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Nenhuma resposta corresponde aos filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAnswers.map((ans) => (
            <div
              key={ans.id}
              className="cyber-glass-card rounded-2xl border border-zinc-800/90 p-5 hover:border-zinc-700 transition-all space-y-3"
            >
              {/* Header with Teacher Gmail metadata */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800/60 font-mono text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                    <span className="font-bold">{ans.teacherName}</span>
                  </div>

                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800/80 text-zinc-400 text-[11px]">
                    <Mail className="w-3 h-3 text-zinc-500" />
                    <span>{ans.teacherEmail}</span>
                  </div>

                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold">
                    TURMA: {ans.targetClass}
                  </span>
                </div>

                <div className="text-[10px] text-zinc-500">
                  {new Date(ans.submittedAt).toLocaleString('pt-BR')}
                </div>
              </div>

              {/* Question title */}
              <h3 className="text-sm font-bold text-zinc-100">
                {ans.questionTitle}
              </h3>

              {/* Registered value */}
              <div className="bg-zinc-950/80 p-3.5 rounded-xl border border-zinc-800 font-mono text-xs">
                <span className="text-[10px] uppercase text-zinc-500 block mb-1">
                  Diagnóstico Registrado:
                </span>
                {ans.questionType === 'rating' ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            Number(ans.value) >= star
                              ? 'text-zinc-100 fill-zinc-100'
                              : 'text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-zinc-100 font-bold text-sm">
                      ({ans.value} de 5)
                    </span>
                  </div>
                ) : ans.questionType === 'boolean' ? (
                  <span className={`font-bold text-sm ${ans.value ? 'text-zinc-100' : 'text-zinc-400'}`}>
                    {ans.value ? 'SIM // AFIRMATIVO' : 'NÃO // NEGATIVO'}
                  </span>
                ) : (
                  <p className="text-zinc-200 text-xs leading-relaxed whitespace-pre-wrap">
                    {String(ans.value)}
                  </p>
                )}

                {ans.comment && (
                  <div className="mt-2 pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400">
                    <strong className="text-zinc-300">OBSERVAÇÃO COMPLEMENTAR: </strong>
                    {ans.comment}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
