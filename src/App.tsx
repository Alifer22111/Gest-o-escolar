import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Unsubscribe } from 'firebase/firestore';
import { User, TeacherRecord, Question, Answer, ClassRoom } from './types';
import { auth, logOutFirebase, testConnection } from './services/firebase';
import { dbService } from './services/db';
import { Navbar } from './components/Navbar';
import { LoginView } from './components/LoginView';
import { DirectorDashboard } from './components/director/DirectorDashboard';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Database } from 'lucide-react';

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [simulatedTeacher, setSimulatedTeacher] = useState<User | null>(null);

  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);
  const [dbStatus, setDbStatus] = useState<{
    ok: boolean;
    latencyMs: number;
    message: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (dbError) {
    throw dbError;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Boot connection probe
  useEffect(() => {
    testConnection().then(setDbStatus);
  }, []);

  // Auth state & real-time Firestore listeners
  useEffect(() => {
    let unsubs: Unsubscribe[] = [];

    const cleanupSubs = () => {
      unsubs.forEach((u) => u());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      cleanupSubs();
      setSimulatedTeacher(null);

      if (!fbUser) {
        setCurrentUser(null);
        setClasses([]);
        setQuestions([]);
        setTeachers([]);
        setAnswers([]);
        setAuthReady(true);
        setIsLoadingData(false);
        return;
      }

      setIsLoadingData(true);
      try {
        const resolved = await dbService.resolveAuthenticatedUser(fbUser);
        setCurrentUser(resolved);

        // If Director signs in and collections are empty, seed initial school data
        if (resolved.role === 'diretor') {
          const seeded = await dbService.seedInitialDataIfEmpty(resolved.id);
          if (seeded) {
            showToast('Coleções iniciais criadas e populadas no Firestore.');
          }
        }

        const isDirector = resolved.role === 'diretor';

        // Attach onSnapshot real-time listeners only after auth is verified
        unsubs = [
          dbService.subscribeClasses(setClasses, setDbError),
          dbService.subscribeQuestions(setQuestions, setDbError),
          dbService.subscribeTeachers(
            isDirector,
            resolved.email,
            setTeachers,
            setDbError
          ),
          dbService.subscribeAnswers(
            isDirector,
            resolved.id,
            setAnswers,
            setDbError
          ),
        ];
      } catch (err) {
        setDbError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setAuthReady(true);
        setIsLoadingData(false);
      }
    });

    return () => {
      unsubAuth();
      cleanupSubs();
    };
  }, []);

  const handleLogout = async () => {
    setSimulatedTeacher(null);
    await logOutFirebase();
    showToast('Sessão encerrada com segurança.');
  };

  const handleSimulateLoginAsTeacher = (teacher: TeacherRecord) => {
    setSimulatedTeacher({
      id: teacher.id,
      uid: currentUser?.id,
      name: teacher.name,
      email: teacher.email,
      role: 'professor',
      salas: teacher.salas,
      subject: teacher.subject,
      createdAt: teacher.createdAt,
    });
    showToast(`Visualizando painel como: ${teacher.name}`);
  };

  const handleSeedDatabase = async () => {
    if (!currentUser) return;
    const seeded = await dbService.seedInitialDataIfEmpty(currentUser.id);
    showToast(
      seeded
        ? 'Coleções iniciais populadas no Cloud Firestore.'
        : 'Todas as coleções já possuem registros ativos.'
    );
  };

  const handleResetDatabase = async () => {
    if (!currentUser) return;
    if (
      window.confirm(
        'Confirmar restauração do banco de dados no Firestore para o estado padrão de demonstração?'
      )
    ) {
      await dbService.resetDatabase(currentUser.id);
      showToast('Banco de dados Firestore restaurado com sucesso.');
    }
  };

  // Director Actions
  const handleAddQuestion = async (
    qData: Omit<Question, 'id' | 'createdAt' | 'createdBy'>
  ) => {
    await dbService.createQuestion(qData);
    showToast('Nova pergunta salva no Cloud Firestore.');
  };

  const handleDeleteQuestion = async (id: string) => {
    await dbService.deleteQuestion(id);
    showToast('Pergunta removida do Cloud Firestore.');
  };

  const handleAddTeacher = async (teacherData: {
    name: string;
    email: string;
    salas: string[];
    subject?: string;
  }) => {
    await dbService.createTeacher(teacherData);
    showToast(`Docente ${teacherData.name} salvo no Firestore.`);
  };

  const handleDeleteTeacher = async (id: string) => {
    await dbService.deleteTeacher(id);
    showToast('Docente removido do banco de dados.');
  };

  const handleAddClass = async (cData: Omit<ClassRoom, 'id'>) => {
    await dbService.createClass(cData);
    showToast(`Turma ${cData.name} salva no Firestore.`);
  };

  const handleDeleteClass = async (id: string) => {
    await dbService.deleteClass(id);
    showToast('Turma removida do Cloud Firestore.');
  };

  // Teacher / Simulated Teacher Actions
  const handleSaveAnswers = async (
    answersToSave: Array<{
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
  ) => {
    await dbService.saveMultipleAnswers(answersToSave);
    showToast('Respostas persistidas no Cloud Firestore em tempo real!');
  };

  const effectiveUser = simulatedTeacher || currentUser;
  const teacherAnswers = answers.filter(
    (a) =>
      effectiveUser &&
      (a.teacherId === effectiveUser.id ||
        a.teacherEmail.toLowerCase() === effectiveUser.email.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 cyber-grid relative flex flex-col font-sans selection:bg-zinc-100 selection:text-zinc-950">
      <Navbar
        currentUser={currentUser}
        simulatedTeacher={simulatedTeacher}
        dbConnected={Boolean(dbStatus?.ok)}
        onExitSimulation={() => setSimulatedTeacher(null)}
        onLogout={handleLogout}
      />

      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 animate-bounce">
          <div className="flex items-center gap-2.5 px-4 py-3 cyber-glass-card text-zinc-100 text-xs font-mono font-semibold rounded-2xl shadow-2xl border border-zinc-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <Database className="w-4 h-4 text-zinc-300 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <main className="flex-1">
        {!authReady || isLoadingData ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <div className="relative">
              <div className="w-12 h-12 border-2 border-zinc-800 border-t-zinc-200 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Database className="w-5 h-5 text-zinc-400" />
              </div>
            </div>
            <p className="font-mono text-xs text-zinc-400 uppercase tracking-widest">
              [SISTEMA // SINCRONIZANDO GOOGLE CLOUD FIRESTORE...]
            </p>
          </div>
        ) : !effectiveUser ? (
          <LoginView dbStatus={dbStatus} />
        ) : effectiveUser.role === 'diretor' ? (
          <DirectorDashboard
            currentUser={effectiveUser}
            questions={questions}
            answers={answers}
            teachers={teachers}
            classes={classes}
            onAddQuestion={handleAddQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onAddTeacher={handleAddTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onAddClass={handleAddClass}
            onDeleteClass={handleDeleteClass}
            onSimulateLoginAsTeacher={handleSimulateLoginAsTeacher}
            onSeedDatabase={handleSeedDatabase}
            onResetDatabase={handleResetDatabase}
          />
        ) : (
          <TeacherDashboard
            currentUser={effectiveUser}
            questions={questions}
            classes={classes}
            teacherAnswers={teacherAnswers}
            onSaveAnswers={handleSaveAnswers}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
