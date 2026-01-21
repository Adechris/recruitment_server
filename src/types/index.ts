export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  department_id?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Admin {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  role: 'admin' | 'superadmin';
  created_at: Date;
  updated_at: Date;
}

export interface Department {
  id: number;
  name: string;
}

export interface JobPosition {
  id: number;
  department_id: number;
  title: string;
  description?: string;
  created_at: Date;
}

export interface Application {
  id: number;
  user_id: number;
  job_position_id: number;
  status: 'pending' | 'shortlisted' | 'exam' | 'interview' | 'hired' | 'rejected';
  applied_at: Date;
}

export interface Exam {
  id: number;
  title: string;
  description?: string;
  job_position_id: number;
  created_by: number;
  duration_minutes: number;
  is_activated: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Question {
  id: number;
  exam_id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
}

export interface ExamAttempt {
  id: number;
  user_id: number;
  exam_id: number;
  attempt_number: number;
  score: number;
  pass_fail: 'pass' | 'fail' | null;
  remarks?: string;
  reviewed_by?: number;
  started_at: Date;
  completed_at?: Date;
}

export interface ExamAnswer {
  id: number;
  attempt_id: number;
  question_id: number;
  selected_option: 'A' | 'B' | 'C' | 'D';
  is_correct: boolean;
}