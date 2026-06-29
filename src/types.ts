/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BreakDownStep {
  id: string;
  title: string;
  durationMinutes: number;
  status: 'pending' | 'completed';
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  durationMinutes: number;
  difficulty: 'easy' | 'medium' | 'hard';
  importance: 'high' | 'medium' | 'low';
  deadline: string; // ISO string
  status: 'pending' | 'in_progress' | 'completed';
  category: 'study' | 'work' | 'personal' | 'entrepreneur';
  breakDownSteps?: BreakDownStep[];
  createdAt: string; // ISO string
  order: number;
}

export interface ScheduleItem {
  id: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  taskTitle: string;
  isBreak: boolean;
  isCompleted: boolean;
}

export interface EmergencyPlan {
  id: string;
  userId: string;
  generatedAt: string; // ISO string
  items: ScheduleItem[];
  panicLevel: 'low' | 'medium' | 'high' | 'extreme';
  advice: string;
  focusTip: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}
