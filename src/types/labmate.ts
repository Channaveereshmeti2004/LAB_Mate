export type UserRole = 'faculty' | 'student';

export type SubjectStatus = 'Active' | 'Inactive';

export type ProgramStatus = 'Published' | 'Draft' | 'Coming Soon';

export interface VivaQuestion {
  question: string;
  answer: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  department: string;
  designation?: string;
  semester?: string;
  bio?: string;
  createdAt: string;
}

export interface Subject {
  id: string;
  subjectName: string;
  subjectCode: string;
  semester: string;
  department: string;
  description: string;
  imageUrl?: string;
  academicYear: string;
  status: SubjectStatus;
  createdBy: string;
  createdAt: string;
}

export interface ProgramExplanation {
  id: string;
  programId: string;
  startLine: number;
  endLine: number;
  explanation: string;
  sequenceNumber: number;
}

export interface Program {
  id: string;
  subjectId: string;
  experimentNumber: number;
  title: string;
  aim: string;
  problemStatement: string;
  algorithm: string;
  sourceCode: string;
  programmingLanguage: string;
  sampleInput?: string;
  expectedOutput: string;
  timeComplexity: string;
  spaceComplexity: string;
  complexityExplanation: string;
  timeComplexityReasoning?: string;
  spaceComplexityReasoning?: string;
  variablesAndFunctions?: string;
  loopsAndConditions?: string;
  executionWalkthrough?: string;
  vivaQuestions?: VivaQuestion[];
  additionalNotes: string;
  referenceFileName?: string;
  referenceFileDataUrl?: string;
  programImageUrl?: string;
  status: ProgramStatus;
  explanations: ProgramExplanation[];
  createdAt: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  studentId: string;
  programId: string;
  createdAt: string;
}

export interface StudentProgress {
  id: string;
  studentId: string;
  programId: string;
  completionStatus: boolean;
  completedAt: string | null;
}

export interface ProgramView {
  id: string;
  studentId: string;
  studentName: string;
  programId: string;
  viewedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  programId?: string;
  createdAt: string;
}

export interface LabMateStore {
  departments: string[];
  users: User[];
  subjects: Subject[];
  programs: Program[];
  bookmarks: Bookmark[];
  progress: StudentProgress[];
  views: ProgramView[];
  notifications: NotificationItem[];
}
