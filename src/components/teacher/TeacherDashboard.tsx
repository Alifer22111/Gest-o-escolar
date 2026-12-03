import React, { useState, useMemo } from 'react';
import { User, Question, Answer, ClassRoom } from '../../types';
import {
  Send,
  CheckCircle2,
  Star,
  History,
  HelpCircle,
  BookOpen,
} from 'lucide-react';

interface TeacherDashboardProps {
  currentUser: User;
  questions: Question[];
  classes: ClassRoom[];
  teacherAnswers: Answer[];
  onSaveAnswers: (
    answers: Array<{
      id?: string;
      isExisting?: boolean;
      questionId: string;
      questionTitle: string;
      questionType: Question['type'];
      questionCategory: string;
      teacherId: string;
      teacherName: string;
      teacherEmail: string;
      targetClass: string;
      value: string | number | boolean;
      comment?: string;
    }>
  ) => Promise<void>;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  currentUser,
  questions,
  classes,
  teacherAnswers,
  onSaveAnswers,
}) => {
  const teacherClasses = useMemo(() => {
    if (currentUser.salas && currentUser.salas.length > 0) {
      return currentUser.salas;
    }
    return classes.map((c) => c.name);
  }, [currentUser.salas, classes]);

  const [selectedClass, setSelectedClass] = useState<string>(teacherClasses[0] || '6º Ano A');
  const [activeTab, setActiveTab] = useState<'respond' | 'history'>('respond');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  React.useEffect(() => {
    if (teacherClasses.length > 0 && !teacherClasses.includes(selectedClass)) {
      setSelectedClass(teacherClasses[0]);
    }
  }, [teacherClasses, selectedClass]);

  const applicableQuestions = useMemo(() => {
    return questions.filter(
      (q) => q.targetClass === 'all' || q.targetClass === selectedClass
    );
  }, [questions, selectedClass]);

  const [draftValues, setDraftValues] = useState<
    Record<string, { value: string | number | boolean; comment?: string }>
  >({});

  React.useEffect(() => {
    const drafts: Record<string, { value: string | number | boolean; comment?: string }> = {};
    for (const q of applicableQuestions) {
      const existing = teacherAnswers.find(
        (a) => a.questionId === q.id && a.targetClass === selectedClass
      );
      if (existing) {
        drafts[q.id] = {
          value: existing.value,
          comment: existing.comment || '',
        };
      } else {
        drafts[q.id] = {
          value: q.type === 'rating' ? 0 : q.type === 'boolean' ? false : '',
          comment: '',
        };
      }
    }
    setDraftValues(drafts);
    setSuccessToast(null);
  }, [selectedClass, applicableQuestions, teacherAnswers]);

  const answeredCount = useMemo(() => {
    let count = 0;
    for (const q of applicableQuestions) {
      const draft = draftValues[q.id];
      if (!draft) continue;
      if (q.type === 'rating' && typeof draft.value === 'number' && draft.value > 0) count++;
      else if (q.type === 'boolean' && draft.value !== undefined) count++;
      else if ((q.type === 'text' || q.type === 'multiple') && String(draft.value).trim()) count++;
    }
    return count;
  }, [applicableQuestions, draftValues]);

  const handleValueChange = (questionId: string, val: string | number | boolean) => {
    setDraftValues((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        value: val,
      },
    }));
  };

  const handleCommentChange = (questionId: string, comment: string) => {
    setDraftValues((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || { value: '' }),
        comment,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessToast(null);

    try {
      const answersToSave = applicableQuestions.map((q) => {
        const draft = draftValues[q.id] || { value: '', comment: '' };
        const existing = teacherAnswers.find(
          (a) => a.questionId === q.id && a.targetClass === selectedClass
        );

        return {
          id: existing
            ? existing.id
            : `ans-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          isExisting: Boolean(existing),
          questionId: q.id,
          questionTitle: q.title,
          questionType: q.type,
          questionCategory: q.category,
          teacherId: currentUser.id,
          teacherName: currentUser.name,
          teacherEmail: currentUser.email,
          targetClass: selectedClass,
          value: draft.value,
          comment: draft.comment || undefined,
        };
      });

      await onSaveAnswers(answersToSave);

      setSuccessToast(
        `Respostas da turma "${selectedClass}" salvas no Cloud Firestore com sucesso! Diretoria já notificada.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Teacher Command Terminal Header */}
      <div className="cyber-glass-card rounded-3xl p-6 sm:p-8 border border-zinc-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-80" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px] tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>TERMINAL DOCENTE // PROTOCOLO DE AVALIAÇÃO</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-100 tracking-tight">
              Olá, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl font-mono">
              [IDENTIFICAÇÃO: {currentUser.email}] • Registre com precisão o diagnóstico das turmas. Todas as respostas alimentam diretamente o painel de deliberação da Diretoria no Firestore.
            </p>
            {currentUser.subject && (
              <div className="inline-block mt-1 font-mono text-xs text-zinc-300 bg-zinc-900/80 px-2.5 py-1 rounded-md border border-zinc-800">
                DISCIPLINA OPERACIONAL: <span className="text-white font-bold">{currentUser.subject}</span>
              </div>
            )}
          </div>

          <div className="bg-zinc-950/80 rounded-2xl p-4 border border-zinc-800 text-center shrink-0 min-w-[130px]">
            <span className="text-3xl font-mono font-black block text-zinc-100">
              {teacherClasses.length}
            </span>
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block mt-1">
              Turmas Vinculadas
            </span>
          </div>
        </div>
      </div>

      {/* Cyber Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('respond')}
            className={`flex items-center gap-2 py-2.5 px-5 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'respond'
                ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Responder Questionário</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 py-2.5 px-5 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico de Envios ({teacherAnswers.length})</span>
          </button>
        </div>
      </div>

      {/* Main Tab: Responder */}
      {activeTab === 'respond' && (
        <div className="space-y-6">
          <div className="cyber-glass-card p-5 rounded-2xl border border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <label className="block text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  [ALVO // SELECIONE A SALA/TURMA EM AVALIAÇÃO]:
                </label>
                <div className="flex flex-wrap gap-2">
                  {teacherClasses.map((sala) => (
                    <button
                      key={sala}
                      type="button"
                      onClick={() => setSelectedClass(sala)}
                      className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                        selectedClass === sala
                          ? 'bg-zinc-100 text-zinc-950 shadow-md'
                          : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-zinc-800'
                      }`}
                    >
                      {sala}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:text-right bg-zinc-950/80 p-3.5 rounded-xl border border-zinc-800">
                <span className="text-[10px] font-mono text-zinc-500 block uppercase tracking-wider">
                  Status de Preenchimento:
                </span>
                <span className="font-mono text-sm font-black text-zinc-100">
                  {answeredCount} / {applicableQuestions.length} respondidas
                </span>
                <div className="w-36 h-2 bg-zinc-900 rounded-full mt-2 overflow-hidden border border-zinc-800">
                  <div
                    className="h-full bg-zinc-100 transition-all duration-300 shadow-sm shadow-zinc-100"
                    style={{
                      width: `${
                        applicableQuestions.length > 0
                          ? (answeredCount / applicableQuestions.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {successToast && (
            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-700 text-zinc-100 flex items-start gap-3 shadow-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
                  CONFIRMAÇÃO // DADOS SALVOS NO FIRESTORE
                </strong>
                <p className="text-xs text-zinc-300 mt-1 font-mono">{successToast}</p>
              </div>
            </div>
          )}

          {applicableQuestions.length === 0 ? (
            <div className="cyber-glass-card rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
              <HelpCircle className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-zinc-200">
                Nenhum questionário ativo para esta turma
              </h3>
              <p className="text-xs text-zinc-500 mt-1 font-mono max-w-sm mx-auto">
                A Diretoria ainda não registrou perguntas específicas para a turma {selectedClass}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {applicableQuestions.map((q, idx) => {
                const currentDraft = draftValues[q.id] || { value: '', comment: '' };

                return (
                  <div
                    key={q.id}
                    className="cyber-glass-card rounded-2xl border border-zinc-800 p-5 sm:p-6 space-y-4 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-zinc-500 font-bold">
                            #{String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                            {q.category}
                          </span>
                          {q.required && (
                            <span className="font-mono text-[9px] uppercase text-zinc-300 font-bold bg-zinc-800/80 px-1.5 py-0.5 rounded">
                              * Obrigatória
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-zinc-100 leading-snug">
                          {q.title}
                        </h3>
                        {q.description && (
                          <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                            {q.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2">
                      {q.type === 'rating' && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                            Escala de Avaliação (1 a 5):
                          </span>
                          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                            {[1, 2, 3, 4, 5].map((star) => {
                              const isSelected = (currentDraft.value as number) >= star;
                              const isExact = (currentDraft.value as number) === star;
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => handleValueChange(q.id, star)}
                                  className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                                    isExact
                                      ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg shadow-zinc-100/20'
                                      : isSelected
                                      ? 'bg-zinc-800 text-zinc-100 border-zinc-600'
                                      : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isExact
                                        ? 'text-zinc-950 fill-zinc-950'
                                        : isSelected
                                        ? 'text-zinc-100 fill-zinc-100'
                                        : 'text-zinc-600'
                                    }`}
                                  />
                                  <span>{star}</span>
                                </button>
                              );
                            })}
                          </div>
                          {(currentDraft.value as number) > 0 && (
                            <span className="font-mono text-xs text-zinc-400 block mt-1">
                              [NOTA REGISTRADA: {currentDraft.value as number} / 5]
                            </span>
                          )}
                        </div>
                      )}

                      {q.type === 'boolean' && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                            Decisão Binária:
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleValueChange(q.id, true)}
                              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                currentDraft.value === true
                                  ? 'bg-zinc-100 text-zinc-950 border-white shadow-lg shadow-zinc-100/20'
                                  : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 border-zinc-800'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>SIM // AFIRMATIVO</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleValueChange(q.id, false)}
                              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                currentDraft.value === false
                                  ? 'bg-zinc-800 text-zinc-100 border-zinc-600 shadow-md'
                                  : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 border-zinc-800'
                              }`}
                            >
                              <span>NÃO // NEGATIVO</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {q.type === 'text' && (
                        <div>
                          <textarea
                            rows={3}
                            required={q.required}
                            placeholder="Descreva detalhadamente as observações pedagógicas e operacionais para a Diretoria..."
                            value={String(currentDraft.value || '')}
                            onChange={(e) => handleValueChange(q.id, e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                          />
                        </div>
                      )}

                      {q.type === 'multiple' && q.options && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                            Selecione a Opção Correspondente:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleValueChange(q.id, opt)}
                                className={`text-left p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                                  currentDraft.value === opt
                                    ? 'bg-zinc-100 text-zinc-950 border-white font-bold'
                                    : 'bg-zinc-950/80 hover:bg-zinc-900 text-zinc-300 border-zinc-800'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="mt-3 pt-3 border-t border-zinc-800/80">
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">
                          Observação Adicional / Anotação Complementar (Opcional):
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Alunos com alto rendimento, sugerir projeto interdisciplinar..."
                          value={currentDraft.comment || ''}
                          onChange={(e) => handleCommentChange(q.id, e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-mono border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600 bg-zinc-950 text-zinc-200 placeholder-zinc-700"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="sticky bottom-4 z-20 cyber-glass-card p-4 rounded-2xl border border-zinc-700 shadow-2xl flex items-center justify-between gap-4">
                <div className="text-xs font-mono text-zinc-400 hidden sm:block">
                  <span>REGISTRO EM NOME DE: </span>
                  <strong className="text-zinc-100">{currentUser.name}</strong> ({currentUser.email})
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-100 hover:bg-white text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4 text-zinc-950" />
                  <span>
                    {isSubmitting
                      ? 'Persistindo no Firestore...'
                      : `Transmitir Respostas (${selectedClass})`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="cyber-glass-card rounded-2xl border border-zinc-800 p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-zinc-100 text-base">
                Histórico de Respostas Registradas
              </h3>
              <p className="text-xs text-zinc-400 font-mono">
                [AUDITORIA // LOGS DE RESPOSTAS SUBMETIDAS PELO DOCENTE]
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-zinc-300 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-md">
              {teacherAnswers.length} registros
            </span>
          </div>

          {teacherAnswers.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 font-mono text-xs">
              Nenhuma resposta submetida até o momento. Acesse a aba "Responder Questionário" para iniciar.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {teacherAnswers.map((ans) => (
                <div key={ans.id} className="py-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-zinc-200 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                      TURMA: {ans.targetClass}
                    </span>
                    <span className="text-zinc-500">
                      {new Date(ans.submittedAt).toLocaleString('pt-BR')}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-zinc-200">
                    {ans.questionTitle}
                  </h4>

                  <div className="text-xs bg-zinc-950/80 p-3 rounded-xl border border-zinc-800 font-mono">
                    <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">
                      Dado Registrado:
                    </span>
                    <span className="text-zinc-100 font-semibold text-sm">
                      {ans.questionType === 'rating' ? (
                        <span className="flex items-center gap-1.5 text-zinc-100 font-bold">
                          <Star className="w-3.5 h-3.5 fill-zinc-100 text-zinc-100" />
                          {ans.value} de 5 Estrelas
                        </span>
                      ) : ans.questionType === 'boolean' ? (
                        ans.value === true ? (
                          <span className="text-zinc-100 font-bold">SIM // AFIRMATIVO</span>
                        ) : (
                          <span className="text-zinc-400 font-bold">NÃO // NEGATIVO</span>
                        )
                      ) : (
                        String(ans.value)
                      )}
                    </span>
                    {ans.comment && (
                      <p className="text-zinc-400 text-xs mt-1.5 border-t border-zinc-800/60 pt-1.5">
                        OBS: {ans.comment}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
