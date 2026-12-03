import React, { useState } from 'react';
import { User, TeacherRecord, Question, Answer, ClassRoom } from '../../types';
import { DirectorQuestions } from './DirectorQuestions';
import { DirectorAnswers } from './DirectorAnswers';
import { DirectorTeachers } from './DirectorTeachers';
import { DirectorClasses } from './DirectorClasses';
import { DirectorDatabase } from './DirectorDatabase';
import {
  ClipboardList,
  MessageSquare,
  Users,
  Building2,
  Database,
} from 'lucide-react';

interface DirectorDashboardProps {
  currentUser: User;
  questions: Question[];
  answers: Answer[];
  teachers: TeacherRecord[];
  classes: ClassRoom[];
  onAddQuestion: (q: Omit<Question, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
  onAddTeacher: (teacherData: {
    name: string;
    email: string;
    salas: string[];
    subject?: string;
  }) => Promise<void>;
  onDeleteTeacher: (id: string) => Promise<void>;
  onAddClass: (c: Omit<ClassRoom, 'id'>) => Promise<void>;
  onDeleteClass: (id: string) => Promise<void>;
  onSimulateLoginAsTeacher: (teacher: TeacherRecord) => void;
  onSeedDatabase: () => Promise<void>;
  onResetDatabase: () => Promise<void>;
}

export const DirectorDashboard: React.FC<DirectorDashboardProps> = ({
  currentUser,
  questions,
  answers,
  teachers,
  classes,
  onAddQuestion,
  onDeleteQuestion,
  onAddTeacher,
  onDeleteTeacher,
  onAddClass,
  onDeleteClass,
  onSimulateLoginAsTeacher,
  onSeedDatabase,
  onResetDatabase,
}) => {
  const [activeTab, setActiveTab] = useState<
    'answers' | 'questions' | 'teachers' | 'classes' | 'database'
  >('answers');

  // Map TeacherRecord to User shape for DirectorAnswers / DirectorClasses compatibility
  const teacherUsers: User[] = teachers.map((t) => ({
    id: t.id,
    name: t.name,
    email: t.email,
    role: 'professor',
    salas: t.salas,
    subject: t.subject,
    createdAt: t.createdAt,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Cyber Command Header */}
      <div className="cyber-glass-card rounded-3xl p-6 sm:p-8 border border-zinc-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-80" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px] tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>TERMINAL DE GESTÃO // GOOGLE CLOUD FIRESTORE EM TEMPO REAL</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-100 tracking-tight">
              Painel Geral da Diretoria
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl font-mono">
              [SESSÃO ATIVA: {currentUser.name} ({currentUser.email})] • Todas as deliberações, turmas e diagnósticos são sincronizados em tempo real com o Firestore.
            </p>
          </div>

          {/* Quick HUD Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="bg-zinc-950/80 rounded-2xl p-3 border border-zinc-800 text-center">
              <span className="text-2xl font-mono font-black text-zinc-100 block">{answers.length}</span>
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">Feedbacks</span>
            </div>
            <div className="bg-zinc-950/80 rounded-2xl p-3 border border-zinc-800 text-center">
              <span className="text-2xl font-mono font-black text-zinc-100 block">{questions.length}</span>
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">Questões</span>
            </div>
            <div className="bg-zinc-950/80 rounded-2xl p-3 border border-zinc-800 text-center">
              <span className="text-2xl font-mono font-black text-zinc-100 block">{teachers.length}</span>
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">Docentes</span>
            </div>
            <div className="bg-zinc-950/80 rounded-2xl p-3 border border-zinc-800 text-center">
              <span className="text-2xl font-mono font-black text-zinc-100 block">{classes.length}</span>
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">Turmas</span>
            </div>
          </div>
        </div>
      </div>

      {/* Cyber Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-800/80 font-mono text-xs">
        <button
          onClick={() => setActiveTab('answers')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'answers'
              ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Respostas ({answers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('questions')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'questions'
              ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Perguntas ({questions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('teachers')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'teachers'
              ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Professores ({teachers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'classes'
              ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Salas & Turmas ({classes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'database'
              ? 'bg-zinc-100 text-zinc-950 shadow-lg shadow-zinc-100/10'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Banco de Dados</span>
        </button>
      </div>

      {/* Main Tab Views */}
      <div className="transition-all">
        {activeTab === 'answers' && (
          <DirectorAnswers
            answers={answers}
            questions={questions}
            teachers={teacherUsers}
            classes={classes}
          />
        )}

        {activeTab === 'questions' && (
          <DirectorQuestions
            questions={questions}
            classes={classes}
            onAddQuestion={onAddQuestion}
            onDeleteQuestion={onDeleteQuestion}
          />
        )}

        {activeTab === 'teachers' && (
          <DirectorTeachers
            teachers={teachers}
            classes={classes}
            onAddTeacher={onAddTeacher}
            onDeleteTeacher={onDeleteTeacher}
            onSimulateLoginAsTeacher={onSimulateLoginAsTeacher}
          />
        )}

        {activeTab === 'classes' && (
          <DirectorClasses
            classes={classes}
            questions={questions}
            answers={answers}
            teachers={teacherUsers}
            onAddClass={onAddClass}
            onDeleteClass={onDeleteClass}
          />
        )}

        {activeTab === 'database' && (
          <DirectorDatabase
            classes={classes}
            questions={questions}
            teachers={teachers}
            answers={answers}
            onSeedDatabase={onSeedDatabase}
            onResetDatabase={onResetDatabase}
          />
        )}
      </div>
    </div>
  );
};
