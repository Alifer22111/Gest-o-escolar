import { User, Question, Answer, ClassRoom } from '../types';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, testConnection } from './firebase';

const INITIAL_CLASSES: ClassRoom[] = [
  { id: 'c-1', name: '6º Ano A', shift: 'Manhã', roomNumber: 'Sala 101' },
  { id: 'c-2', name: '6º Ano B', shift: 'Tarde', roomNumber: 'Sala 102' },
  { id: 'c-3', name: '7º Ano A', shift: 'Manhã', roomNumber: 'Sala 103' },
  { id: 'c-4', name: '7º Ano B', shift: 'Tarde', roomNumber: 'Sala 104' },
  { id: 'c-5', name: '8º Ano A', shift: 'Manhã', roomNumber: 'Sala 105' },
  { id: 'c-6', name: '9º Ano A', shift: 'Manhã', roomNumber: 'Sala 106' },
  { id: 'c-7', name: '1º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 201' },
  { id: 'c-8', name: '2º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 202' },
  { id: 'c-9', name: '3º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 203' },
];

const INITIAL_USERS: User[] = [
  {
    id: 'u-dir-1',
    name: 'Prof. Carlos Silva (Diretor)',
    email: 'diretoria@escola.edu.br',
    role: 'diretor',
    password: '123',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-prof-1',
    name: 'Profa. Mariana Costa',
    email: 'mariana.costa@escola.edu.br',
    role: 'professor',
    password: '123',
    salas: ['6º Ano A', '7º Ano A'],
    subject: 'Língua Portuguesa e Literatura',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-prof-2',
    name: 'Prof. Lucas Mendes',
    email: 'lucas.mendes@escola.edu.br',
    role: 'professor',
    password: '123',
    salas: ['8º Ano A', '9º Ano A', '1º Ano Médio'],
    subject: 'Matemática e Geometria',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'u-prof-3',
    name: 'Profa. Gabriela Duarte',
    email: 'gabriela.duarte@escola.edu.br',
    role: 'professor',
    password: '123',
    salas: ['6º Ano B', '7º Ano B', '2º Ano Médio'],
    subject: 'Ciências e Biologia',
    createdAt: new Date().toISOString(),
  },
];

const INITIAL_QUESTIONS: Question[] = [
  {
    id: 'q-1',
    title: 'Como você avalia a infraestrutura física da sala (iluminação, ventiladores/ar, carteiras e lousa)?',
    description: 'Informe se há necessidade urgente de manutenção ou reparos.',
    category: 'Infraestrutura',
    targetClass: 'all',
    type: 'rating',
    required: true,
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
    createdBy: 'u-dir-1',
  },
  {
    id: 'q-2',
    title: 'A turma apresenta bom nível de disciplina e atenção durante as aulas?',
    description: 'Considere a pontualidade, respeito e participação.',
    category: 'Convivência e Disciplina',
    targetClass: 'all',
    type: 'boolean',
    required: true,
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
    createdBy: 'u-dir-1',
  },
  {
    id: 'q-3',
    title: 'Quais os principais desafios de rendimento pedagógico ou defasagem notados nesta turma?',
    description: 'Descreva dificuldades de leitura, cálculos ou entrega de tarefas.',
    category: 'Desempenho Pedagógico',
    targetClass: 'all',
    type: 'text',
    required: true,
    createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    createdBy: 'u-dir-1',
  },
  {
    id: 'q-4',
    title: 'Os recursos didáticos e livros didáticos foram entregues a todos os estudantes desta sala?',
    description: 'Verifique se há alunos aguardando material.',
    category: 'Recursos Didáticos',
    targetClass: 'all',
    type: 'boolean',
    required: false,
    createdAt: new Date(Date.now() - 3600000 * 24 * 1).toISOString(),
    createdBy: 'u-dir-1',
  },
];

const INITIAL_ANSWERS: Answer[] = [
  {
    id: 'ans-1',
    questionId: 'q-1',
    questionTitle: 'Como você avalia a infraestrutura física da sala (iluminação, ventiladores/ar, carteiras e lousa)?',
    questionType: 'rating',
    questionCategory: 'Infraestrutura',
    teacherId: 'u-prof-1',
    teacherName: 'Profa. Mariana Costa',
    teacherEmail: 'mariana.costa@escola.edu.br',
    targetClass: '6º Ano A',
    value: 4,
    comment: 'Sala muito boa, apenas um ventilador traseiro precisa de revisão.',
    submittedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: 'ans-2',
    questionId: 'q-2',
    questionTitle: 'A turma apresenta bom nível de disciplina e atenção durante as aulas?',
    questionType: 'boolean',
    questionCategory: 'Convivência e Disciplina',
    teacherId: 'u-prof-1',
    teacherName: 'Profa. Mariana Costa',
    teacherEmail: 'mariana.costa@escola.edu.br',
    targetClass: '6º Ano A',
    value: true,
    comment: 'Alunos muito participativos e respeitosos.',
    submittedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: 'ans-3',
    questionId: 'q-3',
    questionTitle: 'Quais os principais desafios de rendimento pedagógico ou defasagem notados nesta turma?',
    questionType: 'text',
    questionCategory: 'Desempenho Pedagógico',
    teacherId: 'u-prof-1',
    teacherName: 'Profa. Mariana Costa',
    teacherEmail: 'mariana.costa@escola.edu.br',
    targetClass: '6º Ano A',
    value: 'Alguns alunos demonstram dificuldade na interpretação de textos mais longos.',
    submittedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: 'ans-4',
    questionId: 'q-1',
    questionTitle: 'Como você avalia a infraestrutura física da sala (iluminação, ventiladores/ar, carteiras e lousa)?',
    questionType: 'rating',
    questionCategory: 'Infraestrutura',
    teacherId: 'u-prof-2',
    teacherName: 'Prof. Lucas Mendes',
    teacherEmail: 'lucas.mendes@escola.edu.br',
    targetClass: '8º Ano A',
    value: 5,
    comment: 'Excelente ambiente com projetor funcionando perfeitamente.',
    submittedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'ans-5',
    questionId: 'q-2',
    questionTitle: 'A turma apresenta bom nível de disciplina e atenção durante as aulas?',
    questionType: 'boolean',
    questionCategory: 'Convivência e Disciplina',
    teacherId: 'u-prof-2',
    teacherName: 'Prof. Lucas Mendes',
    teacherEmail: 'lucas.mendes@escola.edu.br',
    targetClass: '8º Ano A',
    value: true,
    comment: 'Turma focada nos exercícios de matemática.',
    submittedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

class DatabaseService {
  private isInitialized = false;
  private isUsingFirestore = true;

  public async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await testConnection();
      // Check if Firestore collections have documents; if not, seed initial data
      const usersSnap = await getDocs(collection(db, 'users'));
      if (usersSnap.empty) {
        await this.seedFirestoreInitialData();
      }
      this.isUsingFirestore = true;
      this.isInitialized = true;
    } catch (err) {
      console.warn('Firestore initial check encountered warning/error, checking fallback:', err);
      // Still set initialized so the application functions properly
      this.initLocalStorageFallback();
      this.isInitialized = true;
    }
  }

  public isCloudConnected(): boolean {
    return this.isUsingFirestore;
  }

  private async seedFirestoreInitialData(): Promise<void> {
    try {
      const batch = writeBatch(db);

      for (const u of INITIAL_USERS) {
        batch.set(doc(db, 'users', u.id), u);
      }
      for (const q of INITIAL_QUESTIONS) {
        batch.set(doc(db, 'questions', q.id), q);
      }
      for (const a of INITIAL_ANSWERS) {
        batch.set(doc(db, 'answers', a.id), a);
      }
      for (const c of INITIAL_CLASSES) {
        batch.set(doc(db, 'classes', c.id), c);
      }

      await batch.commit();
      console.log('Dados iniciais provisionados no Firestore com sucesso.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch/seed');
    }
  }

  private initLocalStorageFallback(): void {
    if (!localStorage.getItem('eg_users')) {
      localStorage.setItem('eg_users', JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem('eg_questions')) {
      localStorage.setItem('eg_questions', JSON.stringify(INITIAL_QUESTIONS));
    }
    if (!localStorage.getItem('eg_answers')) {
      localStorage.setItem('eg_answers', JSON.stringify(INITIAL_ANSWERS));
    }
    if (!localStorage.getItem('eg_classes')) {
      localStorage.setItem('eg_classes', JSON.stringify(INITIAL_CLASSES));
    }
  }

  // --- Users API ---
  public async getUsers(): Promise<User[]> {
    await this.init();
    const path = 'users';
    try {
      const snap = await getDocs(collection(db, path));
      if (!snap.empty) {
        const users = snap.docs.map((d) => d.data() as User);
        localStorage.setItem('eg_users', JSON.stringify(users));
        return users;
      }
    } catch (error) {
      console.warn('Falha ao ler usuários do Firestore, lendo backup local:', error);
    }
    // Fallback
    const cached = localStorage.getItem('eg_users');
    return cached ? JSON.parse(cached) : INITIAL_USERS;
  }

  public async getUserByEmail(email: string): Promise<User | undefined> {
    const users = await this.getUsers();
    return users.find((u) => u.email.trim().toLowerCase() === email.trim().toLowerCase());
  }

  public async saveUser(user: User): Promise<void> {
    await this.init();
    const path = `users/${user.id}`;
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    // Update local cache
    const users = await this.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    localStorage.setItem('eg_users', JSON.stringify(users));
  }

  public async deleteUser(id: string): Promise<void> {
    await this.init();
    const path = `users/${id}`;
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    // Update local cache
    const users = (await this.getUsers()).filter((u) => u.id !== id);
    localStorage.setItem('eg_users', JSON.stringify(users));
  }

  // --- Questions API ---
  public async getQuestions(): Promise<Question[]> {
    await this.init();
    const path = 'questions';
    try {
      const snap = await getDocs(collection(db, path));
      if (!snap.empty) {
        const questions = snap.docs.map((d) => d.data() as Question);
        localStorage.setItem('eg_questions', JSON.stringify(questions));
        return questions;
      }
    } catch (error) {
      console.warn('Falha ao ler questões do Firestore, lendo backup local:', error);
    }
    const cached = localStorage.getItem('eg_questions');
    return cached ? JSON.parse(cached) : INITIAL_QUESTIONS;
  }

  public async saveQuestion(question: Question): Promise<void> {
    await this.init();
    const path = `questions/${question.id}`;
    try {
      await setDoc(doc(db, 'questions', question.id), question);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    const questions = await this.getQuestions();
    const idx = questions.findIndex((q) => q.id === question.id);
    if (idx >= 0) questions[idx] = question;
    else questions.push(question);
    localStorage.setItem('eg_questions', JSON.stringify(questions));
  }

  public async deleteQuestion(id: string): Promise<void> {
    await this.init();
    const path = `questions/${id}`;
    try {
      await deleteDoc(doc(db, 'questions', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }

    // Delete associated answers from Firestore
    try {
      const answers = await this.getAnswers();
      const toDelete = answers.filter((a) => a.questionId === id);
      for (const ans of toDelete) {
        await deleteDoc(doc(db, 'answers', ans.id));
      }
    } catch (err) {
      console.warn('Erro ao remover respostas associadas:', err);
    }

    const questions = (await this.getQuestions()).filter((q) => q.id !== id);
    localStorage.setItem('eg_questions', JSON.stringify(questions));
  }

  // --- Answers API ---
  public async getAnswers(): Promise<Answer[]> {
    await this.init();
    const path = 'answers';
    try {
      const snap = await getDocs(collection(db, path));
      if (!snap.empty) {
        const answers = snap.docs.map((d) => d.data() as Answer);
        localStorage.setItem('eg_answers', JSON.stringify(answers));
        return answers;
      }
    } catch (error) {
      console.warn('Falha ao ler respostas do Firestore, lendo backup local:', error);
    }
    const cached = localStorage.getItem('eg_answers');
    return cached ? JSON.parse(cached) : INITIAL_ANSWERS;
  }

  public async saveAnswer(answer: Answer): Promise<void> {
    await this.init();
    const path = `answers/${answer.id}`;
    try {
      await setDoc(doc(db, 'answers', answer.id), answer);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    const answers = await this.getAnswers();
    const idx = answers.findIndex((a) => a.id === answer.id);
    if (idx >= 0) answers[idx] = answer;
    else answers.push(answer);
    localStorage.setItem('eg_answers', JSON.stringify(answers));
  }

  public async saveMultipleAnswers(answers: Answer[]): Promise<void> {
    await this.init();
    try {
      const batch = writeBatch(db);
      for (const ans of answers) {
        batch.set(doc(db, 'answers', ans.id), ans);
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'answers/batch');
    }

    const existing = await this.getAnswers();
    const updated = [...existing];
    for (const ans of answers) {
      const idx = updated.findIndex((a) => a.id === ans.id);
      if (idx >= 0) updated[idx] = ans;
      else updated.push(ans);
    }
    localStorage.setItem('eg_answers', JSON.stringify(updated));
  }

  // --- Classes API ---
  public async getClasses(): Promise<ClassRoom[]> {
    await this.init();
    const path = 'classes';
    try {
      const snap = await getDocs(collection(db, path));
      if (!snap.empty) {
        const classes = snap.docs.map((d) => d.data() as ClassRoom);
        localStorage.setItem('eg_classes', JSON.stringify(classes));
        return classes;
      }
    } catch (error) {
      console.warn('Falha ao ler turmas do Firestore, lendo backup local:', error);
    }
    const cached = localStorage.getItem('eg_classes');
    return cached ? JSON.parse(cached) : INITIAL_CLASSES;
  }

  public async saveClass(c: ClassRoom): Promise<void> {
    await this.init();
    const path = `classes/${c.id}`;
    try {
      await setDoc(doc(db, 'classes', c.id), c);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    const classes = await this.getClasses();
    const idx = classes.findIndex((cls) => cls.id === c.id);
    if (idx >= 0) classes[idx] = c;
    else classes.push(c);
    localStorage.setItem('eg_classes', JSON.stringify(classes));
  }

  public async deleteClass(id: string): Promise<void> {
    await this.init();
    const path = `classes/${id}`;
    try {
      await deleteDoc(doc(db, 'classes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    const classes = (await this.getClasses()).filter((c) => c.id !== id);
    localStorage.setItem('eg_classes', JSON.stringify(classes));
  }

  // --- Reset database to realistic defaults ---
  public async resetDatabase(): Promise<void> {
    try {
      // Clear Firestore collections
      const [uSnap, qSnap, aSnap, cSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'questions')),
        getDocs(collection(db, 'answers')),
        getDocs(collection(db, 'classes')),
      ]);

      const batch = writeBatch(db);
      uSnap.forEach((d) => batch.delete(d.ref));
      qSnap.forEach((d) => batch.delete(d.ref));
      aSnap.forEach((d) => batch.delete(d.ref));
      cSnap.forEach((d) => batch.delete(d.ref));

      await batch.commit();
      await this.seedFirestoreInitialData();
    } catch (err) {
      console.warn('Reset Firestore parcial, restabelecendo defaults:', err);
    }

    localStorage.removeItem('eg_users');
    localStorage.removeItem('eg_questions');
    localStorage.removeItem('eg_answers');
    localStorage.removeItem('eg_classes');
    this.initLocalStorageFallback();
  }
}

export const dbService = new DatabaseService();
