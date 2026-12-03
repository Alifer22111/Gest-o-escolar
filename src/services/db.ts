import {
  User,
  TeacherRecord,
  Question,
  Answer,
  ClassRoom,
} from '../types';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User as FirebaseAuthUser } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './firebase';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'alifersilva0707@gmail.com';

// Verbatim blueprint constraints
const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

function sanitizeId(raw: string, prefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  if (!cleaned || !ID_PATTERN.test(cleaned)) {
    return `${prefix}-${Date.now()}`;
  }
  return cleaned;
}

function truncate(val: string, maxLength: number): string {
  return val.trim().slice(0, maxLength);
}

function toIsoString(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

const INITIAL_CLASSES_SEED: Array<Omit<ClassRoom, 'createdAt' | 'updatedAt' | 'createdBy'>> = [
  { id: 'c-1', name: '6º Ano A', shift: 'Manhã', roomNumber: 'Sala 101', isActive: true },
  { id: 'c-2', name: '6º Ano B', shift: 'Tarde', roomNumber: 'Sala 102', isActive: true },
  { id: 'c-3', name: '7º Ano A', shift: 'Manhã', roomNumber: 'Sala 103', isActive: true },
  { id: 'c-4', name: '7º Ano B', shift: 'Tarde', roomNumber: 'Sala 104', isActive: true },
  { id: 'c-5', name: '8º Ano A', shift: 'Manhã', roomNumber: 'Sala 105', isActive: true },
  { id: 'c-6', name: '9º Ano A', shift: 'Manhã', roomNumber: 'Sala 106', isActive: true },
  { id: 'c-7', name: '1º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 201', isActive: true },
  { id: 'c-8', name: '2º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 202', isActive: true },
  { id: 'c-9', name: '3º Ano Médio', shift: 'Manhã', roomNumber: 'Sala 203', isActive: true },
];

const INITIAL_TEACHERS_SEED: Array<Omit<TeacherRecord, 'createdAt' | 'updatedAt' | 'createdBy'>> = [
  {
    id: 't-prof-1',
    name: 'Profa. Mariana Costa',
    email: 'mariana.costa@escola.edu.br',
    salas: ['6º Ano A', '7º Ano A'],
    subject: 'Língua Portuguesa e Literatura',
    isActive: true,
  },
  {
    id: 't-prof-2',
    name: 'Prof. Lucas Mendes',
    email: 'lucas.mendes@escola.edu.br',
    salas: ['8º Ano A', '9º Ano A', '1º Ano Médio'],
    subject: 'Matemática e Geometria',
    isActive: true,
  },
  {
    id: 't-prof-3',
    name: 'Profa. Gabriela Duarte',
    email: 'gabriela.duarte@escola.edu.br',
    salas: ['6º Ano B', '7º Ano B', '2º Ano Médio'],
    subject: 'Ciências e Biologia',
    isActive: true,
  },
];

const INITIAL_QUESTIONS_SEED: Array<Omit<Question, 'createdAt' | 'updatedAt' | 'createdBy'>> = [
  {
    id: 'q-1',
    title: 'Como você avalia a infraestrutura física da sala (iluminação, ventiladores/ar, carteiras e lousa)?',
    description: 'Informe se há necessidade urgente de manutenção ou reparos.',
    category: 'Infraestrutura',
    targetClass: 'all',
    type: 'rating',
    required: true,
    isActive: true,
  },
  {
    id: 'q-2',
    title: 'A turma apresenta bom nível de disciplina e atenção durante as aulas?',
    description: 'Considere a pontualidade, respeito e participação.',
    category: 'Convivência e Disciplina',
    targetClass: 'all',
    type: 'boolean',
    required: true,
    isActive: true,
  },
  {
    id: 'q-3',
    title: 'Quais os principais desafios de rendimento pedagógico ou defasagem notados nesta turma?',
    description: 'Descreva dificuldades de leitura, cálculos ou entrega de tarefas.',
    category: 'Desempenho Pedagógico',
    targetClass: 'all',
    type: 'text',
    required: true,
    isActive: true,
  },
  {
    id: 'q-4',
    title: 'Os recursos didáticos e livros didáticos foram entregues a todos os estudantes desta sala?',
    description: 'Verifique se há alunos aguardando material.',
    category: 'Recursos Didáticos',
    targetClass: 'all',
    type: 'boolean',
    required: false,
    isActive: true,
  },
];

class FirestoreDatabaseService {
  // --- Auth Profile & Role Resolution ---
  public async resolveAuthenticatedUser(fbUser: FirebaseAuthUser): Promise<User> {
    const uid = sanitizeId(fbUser.uid, 'u');
    const email = truncate((fbUser.email || '').toLowerCase(), 150);
    const displayName = truncate(fbUser.displayName || email.split('@')[0] || 'Usuário', 150);

    const isBootstrapped = email === BOOTSTRAPPED_ADMIN_EMAIL;
    let isDelegatedAdmin = false;

    if (!isBootstrapped) {
      const adminPath = `admins/${uid}`;
      try {
        const adminDoc = await getDoc(doc(db, 'admins', uid));
        isDelegatedAdmin = adminDoc.exists();
      } catch {
        isDelegatedAdmin = false;
      }
    }

    const expectedRole = isBootstrapped || isDelegatedAdmin ? 'diretor' : 'professor';

    // Check pre-registered teacher metadata for salas/subject
    let matchedTeacher: TeacherRecord | null = null;
    try {
      const tSnap = await getDocs(
        query(collection(db, 'teachers'), where('email', '==', email))
      );
      if (!tSnap.empty) {
        matchedTeacher = tSnap.docs[0].data() as TeacherRecord;
      }
    } catch {
      // Teacher might not be pre-registered yet
    }

    const userPath = `users/${uid}`;
    let existingUser: User | null = null;
    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const d = userSnap.data();
        existingUser = {
          id: d.id,
          uid: d.uid,
          name: d.name,
          email: d.email,
          role: d.role,
          salas: d.salas || [],
          subject: d.subject,
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (!existingUser) {
      const payload: Record<string, unknown> = {
        id: uid,
        uid,
        name: matchedTeacher?.name ? truncate(matchedTeacher.name, 150) : displayName,
        email,
        role: expectedRole,
        salas: (matchedTeacher?.salas || []).slice(0, 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (matchedTeacher?.subject) {
        payload.subject = truncate(matchedTeacher.subject, 100);
      }

      try {
        await setDoc(doc(db, 'users', uid), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }

      return {
        id: uid,
        uid,
        name: String(payload.name),
        email,
        role: expectedRole,
        salas: (payload.salas as string[]) || [],
        subject: matchedTeacher?.subject,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    // Sync salas/subject from teacher directory if professor
    if (matchedTeacher && existingUser.role === 'professor') {
      const nextSalas = (matchedTeacher.salas || []).slice(0, 30);
      const nextSubject = matchedTeacher.subject ? truncate(matchedTeacher.subject, 100) : undefined;
      const updatePayload: Record<string, unknown> = {
        salas: nextSalas,
        updatedAt: serverTimestamp(),
      };
      if (nextSubject) updatePayload.subject = nextSubject;

      try {
        await updateDoc(doc(db, 'users', uid), updatePayload);
        existingUser.salas = nextSalas;
        if (nextSubject) existingUser.subject = nextSubject;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }

    return existingUser;
  }

  // --- Seed / Populate Initial School Data in Firestore ---
  public async seedInitialDataIfEmpty(adminUid: string): Promise<boolean> {
    const safeUid = sanitizeId(adminUid, 'admin');

    try {
      const [classesSnap, questionsSnap, teachersSnap] = await Promise.all([
        getDocs(query(collection(db, 'classes'), where('isActive', '==', true))),
        getDocs(query(collection(db, 'questions'), where('isActive', '==', true))),
        getDocs(collection(db, 'teachers')),
      ]);

      if (!classesSnap.empty && !questionsSnap.empty && !teachersSnap.empty) {
        return false;
      }

      const batch1 = writeBatch(db);
      let hasWrites = false;

      if (classesSnap.empty) {
        for (const cls of INITIAL_CLASSES_SEED) {
          const id = sanitizeId(cls.id, 'c');
          batch1.set(doc(db, 'classes', id), {
            id,
            name: truncate(cls.name, 100),
            shift: cls.shift,
            ...(cls.roomNumber ? { roomNumber: truncate(cls.roomNumber, 100) } : {}),
            isActive: true,
            createdBy: safeUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          hasWrites = true;
        }
      }

      if (teachersSnap.empty) {
        for (const t of INITIAL_TEACHERS_SEED) {
          const id = sanitizeId(t.id, 't');
          batch1.set(doc(db, 'teachers', id), {
            id,
            name: truncate(t.name, 150),
            email: truncate(t.email.toLowerCase(), 150),
            salas: t.salas.slice(0, 30).map((s) => truncate(s, 100)),
            ...(t.subject ? { subject: truncate(t.subject, 100) } : {}),
            isActive: true,
            createdBy: safeUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          hasWrites = true;
        }
      }

      if (questionsSnap.empty) {
        for (const q of INITIAL_QUESTIONS_SEED) {
          const id = sanitizeId(q.id, 'q');
          batch1.set(doc(db, 'questions', id), {
            id,
            title: truncate(q.title, 500),
            ...(q.description ? { description: truncate(q.description, 1000) } : {}),
            category: truncate(q.category, 100),
            targetClass: truncate(q.targetClass, 100),
            type: q.type,
            required: Boolean(q.required),
            isActive: true,
            createdBy: safeUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          hasWrites = true;
        }
      }

      if (hasWrites) {
        await batch1.commit();
      }

      // Commit sample answers in a second batch so referenced questions exist
      const answersSnap = await getDocs(collection(db, 'answers'));
      if (answersSnap.empty) {
        const batch2 = writeBatch(db);
        const sampleAnswers = [
          {
            id: 'ans-1',
            questionId: 'q-1',
            questionTitle: INITIAL_QUESTIONS_SEED[0].title,
            questionType: 'rating',
            questionCategory: 'Infraestrutura',
            teacherId: 't-prof-1',
            teacherUid: safeUid,
            teacherName: 'Profa. Mariana Costa',
            teacherEmail: 'mariana.costa@escola.edu.br',
            targetClass: '6º Ano A',
            value: 4,
            comment: 'Sala muito boa, apenas um ventilador traseiro precisa de revisão.',
          },
          {
            id: 'ans-2',
            questionId: 'q-2',
            questionTitle: INITIAL_QUESTIONS_SEED[1].title,
            questionType: 'boolean',
            questionCategory: 'Convivência e Disciplina',
            teacherId: 't-prof-1',
            teacherUid: safeUid,
            teacherName: 'Profa. Mariana Costa',
            teacherEmail: 'mariana.costa@escola.edu.br',
            targetClass: '6º Ano A',
            value: true,
            comment: 'Alunos muito participativos e respeitosos.',
          },
          {
            id: 'ans-3',
            questionId: 'q-3',
            questionTitle: INITIAL_QUESTIONS_SEED[2].title,
            questionType: 'text',
            questionCategory: 'Desempenho Pedagógico',
            teacherId: 't-prof-1',
            teacherUid: safeUid,
            teacherName: 'Profa. Mariana Costa',
            teacherEmail: 'mariana.costa@escola.edu.br',
            targetClass: '6º Ano A',
            value: 'Alguns alunos demonstram dificuldade na interpretação de textos mais longos.',
          },
        ];

        for (const ans of sampleAnswers) {
          batch2.set(doc(db, 'answers', ans.id), {
            ...ans,
            submittedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch2.commit();
      }

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed/initial');
    }
  }

  public async resetDatabase(adminUid: string): Promise<void> {
    try {
      const [qSnap, aSnap, cSnap, tSnap] = await Promise.all([
        getDocs(query(collection(db, 'questions'), where('isActive', '==', true))),
        getDocs(collection(db, 'answers')),
        getDocs(query(collection(db, 'classes'), where('isActive', '==', true))),
        getDocs(collection(db, 'teachers')),
      ]);

      const batch = writeBatch(db);
      aSnap.forEach((d) => batch.delete(d.ref));
      qSnap.forEach((d) => batch.delete(d.ref));
      cSnap.forEach((d) => batch.delete(d.ref));
      tSnap.forEach((d) => batch.delete(d.ref));
      await batch.commit();

      await this.seedInitialDataIfEmpty(adminUid);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'reset/database');
    }
  }

  // --- Real-Time Listeners (onSnapshot) ---
  public subscribeClasses(
    onData: (classes: ClassRoom[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'classes';
    const q = query(collection(db, path), where('isActive', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            name: data.name,
            shift: data.shift,
            roomNumber: data.roomNumber,
            isActive: data.isActive,
            createdBy: data.createdBy,
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          } as ClassRoom;
        });
        items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        onData(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError) onError(wrapped as Error);
        }
      }
    );
  }

  public subscribeQuestions(
    onData: (questions: Question[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'questions';
    const q = query(collection(db, path), where('isActive', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            title: data.title,
            description: data.description,
            category: data.category,
            targetClass: data.targetClass,
            type: data.type,
            options: data.options,
            required: Boolean(data.required),
            isActive: Boolean(data.isActive),
            createdBy: data.createdBy,
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          } as Question;
        });
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError) onError(wrapped as Error);
        }
      }
    );
  }

  public subscribeTeachers(
    isDirector: boolean,
    userEmail: string,
    onData: (teachers: TeacherRecord[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'teachers';
    const q = isDirector
      ? collection(db, path)
      : query(collection(db, path), where('email', '==', userEmail.toLowerCase()));

    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            name: data.name,
            email: data.email,
            salas: Array.isArray(data.salas) ? data.salas : [],
            subject: data.subject,
            isActive: Boolean(data.isActive),
            createdBy: data.createdBy,
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          } as TeacherRecord;
        });
        items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        onData(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError) onError(wrapped as Error);
        }
      }
    );
  }

  public subscribeAnswers(
    isDirector: boolean,
    userUid: string,
    onData: (answers: Answer[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'answers';
    const q = isDirector
      ? collection(db, path)
      : query(collection(db, path), where('teacherUid', '==', userUid));

    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            questionId: data.questionId,
            questionTitle: data.questionTitle,
            questionType: data.questionType,
            questionCategory: data.questionCategory,
            teacherId: data.teacherId,
            teacherUid: data.teacherUid,
            teacherName: data.teacherName,
            teacherEmail: data.teacherEmail,
            targetClass: data.targetClass,
            value: data.value,
            comment: data.comment,
            submittedAt: toIsoString(data.submittedAt),
            updatedAt: toIsoString(data.updatedAt),
          } as Answer;
        });
        items.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
        onData(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError) onError(wrapped as Error);
        }
      }
    );
  }

  // --- Mutations ---
  public async createClass(
    cData: Omit<ClassRoom, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ): Promise<void> {
    const uid = sanitizeId(auth.currentUser?.uid || 'admin', 'admin');
    const id = sanitizeId(`c-${Date.now()}`, 'c');
    const path = `classes/${id}`;
    const payload: Record<string, unknown> = {
      id,
      name: truncate(cData.name, 100),
      shift: cData.shift,
      isActive: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cData.roomNumber && cData.roomNumber.trim()) {
      payload.roomNumber = truncate(cData.roomNumber, 100);
    }

    try {
      await setDoc(doc(db, 'classes', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  public async deleteClass(id: string): Promise<void> {
    const safeId = sanitizeId(id, 'c');
    const path = `classes/${safeId}`;
    try {
      await deleteDoc(doc(db, 'classes', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  public async createQuestion(
    qData: Omit<Question, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ): Promise<void> {
    const uid = sanitizeId(auth.currentUser?.uid || 'admin', 'admin');
    const id = sanitizeId(`q-${Date.now()}`, 'q');
    const path = `questions/${id}`;
    const payload: Record<string, unknown> = {
      id,
      title: truncate(qData.title, 500),
      category: truncate(qData.category, 100),
      targetClass: truncate(qData.targetClass, 100),
      type: qData.type,
      required: Boolean(qData.required),
      isActive: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (qData.description && qData.description.trim()) {
      payload.description = truncate(qData.description, 1000);
    }
    if (qData.options && qData.options.length > 0) {
      payload.options = qData.options.slice(0, 20).map((opt) => truncate(opt, 200));
    }

    try {
      await setDoc(doc(db, 'questions', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  public async deleteQuestion(id: string): Promise<void> {
    const safeId = sanitizeId(id, 'q');
    const path = `questions/${safeId}`;
    try {
      await deleteDoc(doc(db, 'questions', safeId));
      // Clean up linked answers if admin
      const linked = await getDocs(
        query(collection(db, 'answers'), where('questionId', '==', safeId))
      );
      if (!linked.empty) {
        const batch = writeBatch(db);
        linked.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  public async createTeacher(teacherData: {
    name: string;
    email: string;
    salas: string[];
    subject?: string;
  }): Promise<void> {
    const uid = sanitizeId(auth.currentUser?.uid || 'admin', 'admin');
    const id = sanitizeId(`t-${Date.now()}`, 't');
    const path = `teachers/${id}`;
    const payload: Record<string, unknown> = {
      id,
      name: truncate(teacherData.name, 150),
      email: truncate(teacherData.email.toLowerCase(), 150),
      salas: teacherData.salas.slice(0, 30).map((s) => truncate(s, 100)),
      isActive: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (teacherData.subject && teacherData.subject.trim()) {
      payload.subject = truncate(teacherData.subject, 100);
    }

    try {
      await setDoc(doc(db, 'teachers', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  public async deleteTeacher(id: string): Promise<void> {
    const safeId = sanitizeId(id, 't');
    const path = `teachers/${safeId}`;
    try {
      await deleteDoc(doc(db, 'teachers', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  public async saveMultipleAnswers(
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
  ): Promise<void> {
    const currentUid = sanitizeId(auth.currentUser?.uid || 'u', 'u');

    try {
      const batch = writeBatch(db);
      for (const ans of answers) {
        const docId = sanitizeId(
          ans.id || `ans-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          'ans'
        );
        const ref = doc(db, 'answers', docId);
        const sanitizedVal =
          typeof ans.value === 'string' ? truncate(ans.value, 4000) : ans.value;

        if (ans.isExisting) {
          const updateData: Record<string, unknown> = {
            questionTitle: truncate(ans.questionTitle, 500),
            questionType: ans.questionType,
            questionCategory: truncate(ans.questionCategory, 100),
            value: sanitizedVal,
            updatedAt: serverTimestamp(),
          };
          if (ans.comment !== undefined && ans.comment.trim()) {
            updateData.comment = truncate(ans.comment, 2000);
          }
          batch.update(ref, updateData);
        } else {
          const createData: Record<string, unknown> = {
            id: docId,
            questionId: sanitizeId(ans.questionId, 'q'),
            questionTitle: truncate(ans.questionTitle, 500),
            questionType: ans.questionType,
            questionCategory: truncate(ans.questionCategory, 100),
            teacherId: sanitizeId(ans.teacherId, 't'),
            teacherUid: currentUid,
            teacherName: truncate(ans.teacherName, 150),
            teacherEmail: truncate(ans.teacherEmail.toLowerCase(), 150),
            targetClass: truncate(ans.targetClass, 100),
            value: sanitizedVal,
            submittedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (ans.comment && ans.comment.trim()) {
            createData.comment = truncate(ans.comment, 2000);
          }
          batch.set(ref, createData);
        }
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'answers/batch');
    }
  }
}

export const dbService = new FirestoreDatabaseService();
