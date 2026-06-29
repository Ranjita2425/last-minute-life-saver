/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { Task, EmergencyPlan } from '../types';

// Helper to check if Firebase is using a real configuration or fallback mock
const isRealFirebase = () => {
  try {
    const isMock = db.app.options.apiKey?.includes('FakeKeyForDevelopmentPreviewOnly');
    return !isMock;
  } catch (e) {
    return false;
  }
};

export const dbService = {
  /**
   * Fetch all tasks for a specific user
   */
  async getTasks(userId: string): Promise<Task[]> {
    if (!userId || userId === 'demo-user' || !isRealFirebase()) {
      const offline = localStorage.getItem('saver_tasks');
      return offline ? JSON.parse(offline) : [];
    }

    try {
      const q = query(
        collection(db, 'tasks'), 
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const tasks: Task[] = [];
      snapshot.forEach(doc => {
        tasks.push({ id: doc.id, ...doc.data() } as Task);
      });
      return tasks;
    } catch (e) {
      console.warn('Firestore fetch failed, falling back to offline cache:', e);
      const offline = localStorage.getItem('saver_tasks');
      return offline ? JSON.parse(offline) : [];
    }
  },

  /**
   * Save or update a single task
   */
  async saveTask(task: Task): Promise<void> {
    if (!task.userId || task.userId === 'demo-user' || !isRealFirebase()) {
      const offline = localStorage.getItem('saver_tasks');
      const list: Task[] = offline ? JSON.parse(offline) : [];
      const index = list.findIndex(t => t.id === task.id);
      if (index > -1) {
        list[index] = task;
      } else {
        list.unshift(task);
      }
      localStorage.setItem('saver_tasks', JSON.stringify(list));
      return;
    }

    try {
      await setDoc(doc(db, 'tasks', task.id), task, { merge: true });
    } catch (e) {
      console.error('Firestore saveTask failed:', e);
      throw e;
    }
  },

  /**
   * Delete a task
   */
  async deleteTask(taskId: string, userId: string): Promise<void> {
    if (!userId || userId === 'demo-user' || !isRealFirebase()) {
      const offline = localStorage.getItem('saver_tasks');
      if (offline) {
        const list: Task[] = JSON.parse(offline);
        const filtered = list.filter(t => t.id !== taskId);
        localStorage.setItem('saver_tasks', JSON.stringify(filtered));
      }
      return;
    }

    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (e) {
      console.error('Firestore deleteTask failed:', e);
      throw e;
    }
  },

  /**
   * Load the active rescue plan
   */
  async getEmergencyPlan(userId: string): Promise<EmergencyPlan | null> {
    if (!userId || userId === 'demo-user' || !isRealFirebase()) {
      const offline = localStorage.getItem('saver_active_plan');
      return offline ? JSON.parse(offline) : null;
    }

    try {
      const q = query(
        collection(db, 'rescue_plans'), 
        where('userId', '==', userId),
        orderBy('generatedAt', 'desc')
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const firstDoc = snapshot.docs[0];
        return { id: firstDoc.id, ...firstDoc.data() } as EmergencyPlan;
      }
      return null;
    } catch (e) {
      console.warn('Firestore active plan load failed:', e);
      const offline = localStorage.getItem('saver_active_plan');
      return offline ? JSON.parse(offline) : null;
    }
  },

  /**
   * Save the active rescue plan
   */
  async saveEmergencyPlan(plan: EmergencyPlan): Promise<void> {
    if (!plan.userId || plan.userId === 'demo-user' || !isRealFirebase()) {
      localStorage.setItem('saver_active_plan', JSON.stringify(plan));
      return;
    }

    try {
      await setDoc(doc(db, 'rescue_plans', plan.id), plan);
    } catch (e) {
      console.error('Firestore saveEmergencyPlan failed:', e);
      throw e;
    }
  }
};
