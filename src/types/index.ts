export type UserRole = 'diretor' | 'professor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  salas?: string[]; // Salas atribuídas (se for professor)
  subject?: string; // Disciplina ministrada
  createdAt: string;
}

export type QuestionType = 'text' | 'rating' | 'boolean' | 'multiple';

export interface Question {
  id: string;
  title: string;
  description?: string;
  category: string;
  targetClass: string; // 'all' ou nome da sala ex: '6º Ano A'
  type: QuestionType;
  options?: string[]; // Para tipo 'multiple'
  required: boolean;
  createdAt: string;
  createdBy: string;
}

export interface Answer {
  id: string;
  questionId: string;
  questionTitle: string;
  questionType: QuestionType;
  questionCategory: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  targetClass: string; // A sala sobre a qual o professor está respondendo
  value: string | number | boolean;
  comment?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  shift: 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  roomNumber?: string;
}
