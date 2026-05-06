
export type LanguageLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface UserProfile {
  name: string;
  targetLanguage: string;
  nativeLanguage: string;
  level: LanguageLevel;
  audacityPoints: number;
  streak: number;
  lastActive: string;
  badges: string[];
  onboarded: boolean;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  personality: string;
  context: string;
  avatar: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  level: LanguageLevel;
  type: 'simulation' | 'real-world';
  status: 'locked' | 'available' | 'completed';
  points: number;
  feedback?: string;
}

export interface Reading {
  id: string;
  title: string;
  content: string;
  summary: string;
  level: LanguageLevel;
  source: string;
  date: string;
  topic: string;
  vocabulary: { word: string; meaning: string; example: string }[];
  questions: { question: string; options: string[]; answer: number }[];
}

export interface DiaryEntry {
  id: string;
  date: string;
  content: string;
  anxietyLevel: number; // 1-10
  reflection: string;
  agentResponse?: string;
}
