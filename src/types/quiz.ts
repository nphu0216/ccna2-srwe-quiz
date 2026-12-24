export type QuestionType = 'single' | 'multiple' | 'matching';
export type ExamCategory = 'checkpoint' | 'final' | 'module';

export interface QuizImage {
  localSrc: string;
  remoteSrc: string;
  alt: string;
  caption?: string;
}

export interface QuizTable {
  headers: string[];
  rows: string[][];
}

export interface QuizOption {
  id: string;
  text: string;
  image?: QuizImage;
}

export interface QuizExplanation {
  text: string;
  bullets: string[];
  codeBlocks: string[];
  tables: QuizTable[];
  images: QuizImage[];
}

export interface QuizQuestion {
  id: string;
  checkpointId: string;
  originalNumber: number;
  sequenceNumber: number;
  type: QuestionType;
  requiredSelections: number;
  prompt: string;
  promptCodeBlocks: string[];
  promptTables: QuizTable[];
  images: QuizImage[];
  options: QuizOption[];
  correctOptionIds: string[];
  explanation: QuizExplanation | null;
}

export interface CheckpointDataset {
  id: string;
  slug: string;
  category: ExamCategory;
  order: number;
  moduleRange: string;
  title: string;
  sourceUrl: string;
  questionCount: number;
  questions: QuizQuestion[];
}

export type SessionMode =
  | { kind: 'checkpoint'; checkpointId: string }
  | { kind: 'all'; category?: ExamCategory }
  | { kind: 'wrong'; checkpointId?: string; title?: string };

export interface QuestionAttempt {
  selectedOptionIds: string[];
  isSubmitted: boolean;
  isCorrect: boolean;
  isRevealed?: boolean;
}

export interface QuizSessionState {
  sessionKey: string;
  mode: SessionMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questionOrder: string[];
  optionOrders: Record<string, string[]>;
  attempts: Record<string, QuestionAttempt>;
  currentIndex: number;
  updatedAt: number;
}

export interface UserSettings {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}
