export type UserRole = 'diretor' | 'professor';

export interface User {
  id: string;
  uid?: string;
  name: string;
  email: string;
  role: UserRole;
  salas?: string[];
  subject?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TeacherRecord {
  id: string;
  name: string;
  email: string;
  salas: string[];
  subject?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type QuestionType = 'text' | 'rating' | 'boolean' | 'multiple';

export interface Question {
  id: string;
  title: string;
  description?: string;
  category: string;
  targetClass: string;
  type: QuestionType;
  options?: string[];
  required: boolean;
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
}

export interface Answer {
  id: string;
  questionId: string;
  questionTitle: string;
  questionType: QuestionType;
  questionCategory: string;
  teacherId: string;
  teacherUid: string;
  teacherName: string;
  teacherEmail: string;
  targetClass: string;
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
  isActive?: boolean;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}
