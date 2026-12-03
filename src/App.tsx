import React, { useState, useEffect } from 'react';
import { User, Question, Answer, ClassRoom } from './types';
import { dbService } from './services/db';
import { Navbar } from './components/Navbar';
import { LoginView } from './components/LoginView';
import { DirectorDashboard } from './components/director/DirectorDashboard';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { RefreshCw, CheckCircle2, Terminal, Cpu, Database } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load database on start
  const loadData = async () => {
    setIsLoading(true);
    try {
      await dbService.init();
      const [loadedUsers, loadedQuestions, loadedAnswers, loadedClasses] = await Promise.all([
        dbService.getUsers(),
        dbService.getQuestions(),
        dbService.getAnswers(),
        dbService.getClasses(),
      ]);

      setUsers(loadedUsers);
      setQuestions(loadedQuestions);
      setAnswers(loadedAnswers);
      setClasses(loadedClasses);

      // Restore session if available
      const savedUserEmail = sessionStorage.getItem('eg_logged_email');
      if (savedUserEmail) {
        const matched = loadedUsers.find(
          (u) => u.email.toLowerCase() === savedUserEmail.toLowerCase()
        );
        if (matched) {
          setCurrentUser(matched);
        }
      }
    } catch (err) {
      console.error('Erro ao sincronizar dados do Firestore:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Auth Handlers
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    sessionStorage.setItem('eg_logged_email', user.email);
    showToast(`Sessão iniciada: ${user.name}`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('eg_logged_email');
  };

  const handleSimulateLoginAsTeacher = (teacher: User) => {
    setCurrentUser(teacher);
    sessionStorage.setItem('eg_logged_email', teacher.email);
    showToast(`Ambiente alternado para: ${teacher.name}`);
  };

  // Database Reset Handler
  const handleResetDB = async () => {
    if (
      window.confirm(
        'Confirmar restauração do banco de dados no Firestore para o estado padrão de demonstração escolar?'
      )
    ) {
      await dbService.resetDatabase();
      await loadData();
      showToast('Banco de dados Firestore reindexado com sucesso.');
    }
  };

  // Director Actions: Questions
  const handleAddQuestion = async (
    qData: Omit<Question, 'id' | 'createdAt' | 'createdBy'>
  ) => {
    const newQuestion: Question = {
      ...qData,
      id: `q-${Date.now()}`,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.id || 'admin',
    };

    await dbService.saveQuestion(newQuestion);
    setQuestions((prev) => [newQuestion, ...prev]);
    showToast('Nova pergunta salva no banco de dados Firestore.');
  };

  const handleDeleteQuestion = async (id: string) => {
    await dbService.deleteQuestion(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setAnswers((prev) => prev.filter((a) => a.questionId !== id));
    showToast('Pergunta e respostas vinculadas foram removidas do Firestore.');
  };

  // Director Actions: Teachers
  const handleAddTeacher = async (teacherData: {
    name: string;
    email: string;
    password: string;
    salas: string[];
    subject?: string;
  }) => {
    const newTeacher: User = {
      id: `u-prof-${Date.now()}`,
      name: teacherData.name,
      email: teacherData.email,
      role: 'professor',
      password: teacherData.password,
      salas: teacherData.salas,
      subject: teacherData.subject,
      createdAt: new Date().toISOString(),
    };

    await dbService.saveUser(newTeacher);
    setUsers((prev) => [...prev, newTeacher]);
    showToast(`Docente ${newTeacher.name} registrado no Firestore.`);
  };

  const handleDeleteTeacher = async (id: string) => {
    await dbService.deleteUser(id);
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast('Acesso de docente revogado no banco de dados.');
  };

  // Director Actions: Classes
  const handleAddClass = async (cData: Omit<ClassRoom, 'id'>) => {
    const newClass: ClassRoom = {
      ...cData,
      id: `c-${Date.now()}`,
    };
    await dbService.saveClass(newClass);
    setClasses((prev) => [...prev, newClass]);
    showToast(`Turma ${newClass.name} provisionada no Firestore.`);
  };

  const handleDeleteClass = async (id: string) => {
    await dbService.deleteClass(id);
    setClasses((prev) => prev.filter((c) => c.id !== id));
    showToast('Turma removida da base do Firestore.');
  };

  // Teacher Actions: Save questionnaire answers
  const handleSaveAnswers = async (answersToSave: Answer[]) => {
    await dbService.saveMultipleAnswers(answersToSave);

    setAnswers((prev) => {
      const updated = [...prev];
      for (const newAns of answersToSave) {
        const idx = updated.findIndex((a) => a.id === newAns.id);
        if (idx >= 0) {
          updated[idx] = newAns;
        } else {
          updated.push(newAns);
        }
      }
      return updated;
    });

    showToast('Respostas persistidas no Cloud Firestore com sucesso!');
  };

  const teachersList = users.filter((u) => u.role === 'professor');
  const teacherAnswers = answers.filter(
    (a) => currentUser && (a.teacherId === currentUser.id || a.teacherEmail === currentUser.email)
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 cyber-grid relative flex flex-col font-sans selection:bg-zinc-100 selection:text-zinc-950">
      {/* Top Futuristic Navbar */}
      <Navbar
        currentUser={currentUser}
        onLogout={handleLogout}
        onResetDB={handleResetDB}
        onSwitchUserPrompt={handleLogout}
        onGoogleLoginSuccess={handleLogin}
      />

      {/* Futuristic HUD Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 animate-bounce">
          <div className="flex items-center gap-2.5 px-4 py-3 cyber-glass-card text-zinc-100 text-xs font-mono font-semibold rounded-2xl shadow-2xl border border-zinc-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <Database className="w-4 h-4 text-zinc-300 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Main View Area */}
      <main className="flex-1">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <div className="relative">
              <div className="w-12 h-12 border-2 border-zinc-800 border-t-zinc-200 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Database className="w-5 h-5 text-zinc-400" />
              </div>
            </div>
            <p className="font-mono text-xs text-zinc-400 uppercase tracking-widest">
              [SISTEMA // CONECTANDO AO GOOGLE CLOUD FIRESTORE...]
            </p>
          </div>
        ) : !currentUser ? (
          /* Login Screen */
          <LoginView
            onLoginSuccess={handleLogin}
            registeredTeachers={teachersList}
            onResetDB={handleResetDB}
          />
        ) : currentUser.role === 'diretor' ? (
          /* Director Dashboard */
          <DirectorDashboard
            currentUser={currentUser}
            questions={questions}
            answers={answers}
            teachers={teachersList}
            classes={classes}
            onAddQuestion={handleAddQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onAddTeacher={handleAddTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onAddClass={handleAddClass}
            onDeleteClass={handleDeleteClass}
            onSimulateLoginAsTeacher={handleSimulateLoginAsTeacher}
          />
        ) : (
          /* Teacher Dashboard */
          <TeacherDashboard
            currentUser={currentUser}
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
