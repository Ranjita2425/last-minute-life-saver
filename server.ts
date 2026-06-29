/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import mammoth from 'mammoth';

// Load env variables
dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Initialize Gemini SDK with User-Agent header for telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Endpoint 1: Triage a chaotic task list or voice/text brain dump
app.post('/api/gemini/triage', async (req, res) => {
  try {
    const { brainDump, category } = req.body;

    if (!brainDump) {
      return res.status(400).json({ error: 'Brain dump description is required.' });
    }

    const systemInstruction = `
      You are an elite productivity strategist and executive-function assistant.
      Your job is to take a chaotic brain dump, voice transcript, or messy text list of tasks and deadlines, and triage it into a structured, prioritized task list.
      Be realistic about estimated completion times (durationMinutes).
      Ensure each task has:
      - title: concise, active verb-driven title.
      - description: brief explanation of why and what needs to be done.
      - durationMinutes: realistic estimate (usually 15, 30, 45, 60, 90, 120 mins).
      - difficulty: 'easy', 'medium', or 'hard'.
      - importance: 'high', 'medium', or 'low'.
      - category: use 'study', 'work', 'personal', or 'entrepreneur' (default to ${category || 'work'} if unsure).
      - breakDownSteps: a list of 2-5 sub-steps to lower activation energy.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Triage this text/brain dump into a clear JSON task list:\n\n"${brainDump}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          description: 'A list of parsed tasks with breakdown steps',
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              durationMinutes: { type: Type.INTEGER },
              difficulty: { type: Type.STRING, enum: ['easy', 'medium', 'hard'] },
              importance: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
              category: { type: Type.STRING, enum: ['study', 'work', 'personal', 'entrepreneur'] },
              breakDownSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                  },
                  required: ['title', 'durationMinutes']
                }
              }
            },
            required: ['title', 'description', 'durationMinutes', 'difficulty', 'importance', 'category']
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || '[]');
    res.json({ tasks: parsedData });
  } catch (error: any) {
    console.error('Triage Error:', error);
    res.status(500).json({ error: error.message || 'Failed to triage tasks.' });
  }
});

// Endpoint 2: Last-Minute Emergency Rescue Plan Generation
app.post('/api/gemini/rescue', async (req, res) => {
  try {
    const { tasks, panicLevel, currentLocalTime, availableHours } = req.body;

    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: 'A list of tasks is required for rescue mode.' });
    }

    const systemInstruction = `
      You are the "Last-Minute Life Saver" AI. Your mission is to rescue a highly stressed student, entrepreneur, or professional who is in crisis mode (panic level: ${panicLevel || 'medium'}) with only ${availableHours || 4} hours left and several looming deadlines.
      
      Generate a highly optimized, realistic, hour-by-hour emergency schedule beginning at ${currentLocalTime || '10:00 AM'}.
      
      Rules for the rescue schedule:
      1. Sift through the provided tasks and select ONLY the ones that are highest importance & highest urgency to fit into the ${availableHours} hours. Unrealistic task volume must be triaged—comfort the user that some things can be deferred.
      2. Strictly respect duration estimates.
      3. Insert short breaks (e.g., 5-10 mins) or deep breathing intervals to prevent cognitive burnout under high panic.
      4. Output an hour-by-hour sequence of blocks. Each block has a startTime (HH:MM), endTime (HH:MM), taskTitle (or "Break / Deep Breath"), and isBreak (boolean).
      5. Provide an empathetic, hyper-supportive "advice" message that calms their nervous system (avoid toxic productivity, focus on progress over perfection).
      6. Provide a "focusTip" containing a tactical, immediately actionable focus hack (e.g., "The 5-Second Rule", "The Pomodoro Blockout").
    `;

    const prompt = `
      Current local time: ${currentLocalTime}
      Available hours remaining: ${availableHours} hours
      User Panic/Anxiety Level: ${panicLevel}
      Tasks provided:
      ${JSON.stringify(tasks.map(t => ({ title: t.title, duration: t.durationMinutes, importance: t.importance })))}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startTime: { type: Type.STRING, description: 'Format HH:MM' },
                  endTime: { type: Type.STRING, description: 'Format HH:MM' },
                  taskTitle: { type: Type.STRING },
                  isBreak: { type: Type.BOOLEAN }
                },
                required: ['startTime', 'endTime', 'taskTitle', 'isBreak']
              }
            },
            advice: { type: Type.STRING, description: 'Empathetic, reassuring encouragement.' },
            focusTip: { type: Type.STRING, description: 'A highly tactical emergency focus technique.' }
          },
          required: ['items', 'advice', 'focusTip']
        }
      }
    });

    const parsedPlan = JSON.parse(response.text || '{}');
    res.json({ plan: parsedPlan });
  } catch (error: any) {
    console.error('Rescue Plan Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate emergency plan.' });
  }
});

// Endpoint 3: Weekly Review Summary Generation
app.post('/api/gemini/weekly-review', async (req, res) => {
  try {
    const { completedCount, overdueCount, completionRate, longestStreak, mostDelayedCategory, avgDailyWorkTime, tasksSummaryList } = req.body;

    const systemInstruction = `
      You are an expert academic tutor and productivity coach. Your job is to analyze the user's weekly task statistics and generate a concise, supportive, and highly motivating 1-2 sentence weekly review summary.
      Keep it short, clear, and action-oriented. Highlight what went well and where they can improve, or warn them if they have overdue tasks.
      Example 1: "This week you completed most coding tasks on time but postponed documentation twice. Let's aim to tackle documentation first next week!"
      Example 2: "Amazing job! You maintained a 3-day streak and finished 100% of your entrepreneurship milestones on time."
    `;

    const prompt = `
      Analyze the following weekly stats for the user:
      - Completed Tasks: ${completedCount}
      - Overdue Tasks: ${overdueCount}
      - Completion Rate: ${completionRate}%
      - Longest Productivity Streak: ${longestStreak} days
      - Most Delayed Category: ${mostDelayedCategory}
      - Average Daily Work Time: ${avgDailyWorkTime}
      - Task list sample (title, status, category): ${JSON.stringify(tasksSummaryList || [])}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
      }
    });

    const summaryText = response.text || 'Keep pushing! Focus on completing overdue items to regain momentum.';
    res.json({ summary: summaryText.trim() });
  } catch (error: any) {
    console.error('Weekly Review Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate weekly review summary.' });
  }
});

// Endpoint: Adjust schedule using Gemini
app.post('/api/gemini/adjust-schedule', async (req, res) => {
  try {
    const { tasks, movedTaskId, newDeadline } = req.body;

    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: 'Tasks array is required' });
    }

    const systemInstruction = `
      You are an advanced AI productivity scheduler. The user has manually moved/rescheduled one of their tasks (the "moved task") to a new deadline.
      Your job is to review the other pending tasks in the schedule and adjust their deadlines to prevent overload and resolve bottlenecks.
      
      Rules for rescheduling:
      1. DO NOT change the deadline of the moved task (ID: ${movedTaskId}). It must remain at "${newDeadline}".
      2. ONLY adjust deadlines for tasks that are "pending" or "in_progress". Do not adjust completed tasks.
      3. Aim to distribute workload evenly across days (e.g. limit to 2-3 hours or 3 tasks per day max, if possible).
      4. Respect task priorities (importance: high, medium, low). Higher importance tasks should usually be completed earlier or have more buffer time.
      5. Only adjust deadlines if there is a conflict, bottleneck, or overload (e.g. multiple tasks due on the exact same day). If no change is needed for a task, do not include it or keep its deadline as-is.
      6. Output a list of objects with the taskId (id) and its adjusted deadline in ISO format.
    `;

    const prompt = `
      Current Tasks:
      ${JSON.stringify(tasks.map(t => ({
        id: t.id,
        title: t.title,
        status: t.status,
        importance: t.importance,
        durationMinutes: t.durationMinutes,
        deadline: t.id === movedTaskId ? newDeadline : t.deadline,
        category: t.category
      })), null, 2)}

      Adjust the remaining tasks in response to task "${movedTaskId}" being moved to "${newDeadline}".
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            adjustments: {
              type: Type.ARRAY,
              description: 'List of adjusted task deadlines',
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  deadline: { type: Type.STRING, description: 'Adjusted deadline in ISO 8601 format' }
                },
                required: ['id', 'deadline']
              }
            }
          },
          required: ['adjustments']
        }
      }
    });

    const parsedData = JSON.parse(response.text || '{"adjustments": []}');
    res.json(parsedData);
  } catch (error: any) {
    console.error('Schedule Adjustment Error:', error);
    res.status(500).json({ error: error.message || 'Failed to adjust schedule.' });
  }
});

// Endpoint 4: Upload and Analyze Assignment
app.post('/api/gemini/analyze-assignment', async (req, res) => {
  try {
    const { fileData, mimeType, fileName } = req.body;

    if (!fileData) {
      return res.status(400).json({ error: 'File data is required.' });
    }

    let contents: any[] = [];
    let extractedText = '';

    const isDocx = mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || (fileName && fileName.endsWith('.docx'));
    const isTxt = mimeType === 'text/plain' || (fileName && fileName.endsWith('.txt'));

    if (isDocx) {
      // Decode base64 to buffer and parse docx via mammoth
      const buffer = Buffer.from(fileData, 'base64');
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
      
      if (!extractedText.trim()) {
        throw new Error('The DOCX file appears to be empty or contains unextractable text.');
      }

      contents.push({
        text: `You are analyzing an assignment document named "${fileName || 'assignment.docx'}". Here is the extracted raw text:\n\n${extractedText}`
      });
    } else if (isTxt) {
      const text = Buffer.from(fileData, 'base64').toString('utf-8');
      contents.push({
        text: `You are analyzing an assignment document named "${fileName || 'assignment.txt'}". Here is the text content:\n\n${text}`
      });
    } else if (mimeType === 'application/pdf' || (mimeType && mimeType.startsWith('image/'))) {
      // Native support in Gemini 3.5 Flash for PDF and Images (JPG/PNG) as inlineData
      contents.push({
        inlineData: {
          mimeType: mimeType,
          data: fileData,
        },
      });
      contents.push({
        text: `Analyze the attached assignment file named "${fileName || 'assignment'}". Extrapolate instructions, subtasks, effort, and deadlines.`,
      });
    } else {
      return res.status(400).json({ error: 'Unsupported file format. Please upload PDF, DOCX, TXT, JPG, or PNG.' });
    }

    const systemInstruction = `
      You are an expert academic tutor and workload planner.
      Your task is to analyze the uploaded assignment document or image and extract key planning parameters.
      
      Extract the following fields and return them strictly in JSON format matching the schema:
      - title: A concise, highly clear title representing the assignment.
      - deadline: If a specific deadline or due date is mentioned in the document, estimate it and format it as an ISO 8601 string (YYYY-MM-DD or full UTC). If no deadline is found, calculate a default deadline exactly 24 hours from now in ISO 8601 string format. (Current time reference: ${new Date().toISOString()}).
      - importantInstructions: A single-paragraph summary of the critical requirements, constraints, guidelines, or grade weight mentioned in the document.
      - durationMinutes: A realistic estimate of the total amount of effort required to complete the assignment from scratch (e.g., 60, 90, 120, 180, 240, 300 minutes).
      - difficulty: Estimate the difficulty as either 'easy', 'medium', or 'hard' based on the guidelines.
      - importance: Set importance to 'high', 'medium', or 'low' (assignments are typically 'high' or 'medium').
      - breakDownSteps: An array of 3 to 6 logical, sequential sub-steps to break down this assignment into smaller actionable milestones. Each sub-step has a title and a durationMinutes estimate.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            deadline: { type: Type.STRING, description: 'ISO 8601 format' },
            importantInstructions: { type: Type.STRING },
            durationMinutes: { type: Type.INTEGER },
            difficulty: { type: Type.STRING, enum: ['easy', 'medium', 'hard'] },
            importance: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
            breakDownSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER }
                },
                required: ['title', 'durationMinutes']
              }
            }
          },
          required: ['title', 'deadline', 'importantInstructions', 'durationMinutes', 'difficulty', 'importance', 'breakDownSteps']
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error('Gemini API returned empty text response.');
    }

    const parsedData = JSON.parse(text);
    res.json({ assignment: parsedData });
  } catch (error: any) {
    console.error('Assignment Analysis Error:', error);
    res.status(500).json({ error: error.message || 'Failed to analyze assignment.' });
  }
});

// Endpoint 5: Interactive Productivity Chatbot utilizing actual tasks
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { message, tasks, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const systemInstruction = `
      You are "Life Saver AI Copilot", an elite academic tutor, workspace planner, and personal productivity coach.
      You have direct, real-time access to the user's actual tasks.
      The current date is Sunday, June 28, 2026. Use this as "today" for all calculations and relative date questions.

      Your tone is extremely concise, objective, encouraging, and direct. Keep your answers short (1-3 lines or bullets maximum) and practical. No fluffy introductory or concluding remarks.

      If the user asks to reschedule tomorrow's tasks:
      - Shift any pending tasks due on Monday, June 29, 2026 (or overdue) to the next day or distribute them.
      - Return the list of adjusted task IDs and their new ISO 8601 deadlines under the "adjustments" key in the JSON output.

      If the user asks to filter tasks (e.g. "Show only assignment-related tasks", "Filter study tasks"):
      - Detect the filter category ('study', 'work', 'personal', 'entrepreneur') or the search string (e.g. "assignment").
      - Return this in the "filter" key in the JSON output.

      Response format:
      You MUST respond with a single, valid JSON object matching the following schema. Keep descriptions and replies highly practical and concise.
      {
        "reply": "Concise markdown string containing your direct answer to the user.",
        "adjustments": [
          { "id": "task-id", "deadline": "YYYY-MM-DDT00:00:00.000Z" }
        ],
        "filter": {
          "category": "study" | "work" | "personal" | "entrepreneur" | "all",
          "searchQuery": "search query string"
        }
      }
    `;

    const contents: any[] = [
      {
        role: 'user',
        parts: [{ text: `Here is my current list of tasks. Please use this as my real task context to answer my question:\n${JSON.stringify(tasks || [], null, 2)}` }]
      },
      {
        role: 'model',
        parts: [{ text: "Got it! I see your task context. I will use this list to answer your questions concisely and practically. Ask away!" }]
      }
    ];

    if (history && Array.isArray(history)) {
      history.forEach((msg: any) => {
        contents.push({
          role: msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: msg.text }]
        });
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            adjustments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  deadline: { type: Type.STRING }
                },
                required: ['id', 'deadline']
              }
            },
            filter: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                searchQuery: { type: Type.STRING }
              }
            }
          },
          required: ['reply']
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error('Gemini API returned empty text response.');
    }

    const parsedData = JSON.parse(text);
    res.json(parsedData);
  } catch (error: any) {
    console.error('AI Copilot Chat Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate chat response.' });
  }
});


// Setup Vite middleware in Development mode, serve static dist/ in Production
async function setupVite() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupVite();
