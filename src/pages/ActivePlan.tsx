/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Task, BreakDownStep } from '../types';
import { Play, CheckCircle2, Clock, Plus, Brain, HelpCircle, ChevronRight, AlertTriangle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PomodoroTimer from '../components/PomodoroTimer';

interface ActivePlanProps {
  tasks: Task[];
  onUpdateTaskSteps: (taskId: string, steps: BreakDownStep[]) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onToggleStepStatus: (taskId: string, stepId: string) => void;
}

export default function ActivePlan({
  tasks,
  onUpdateTaskSteps,
  onToggleTaskStatus,
  onToggleStepStatus,
}: ActivePlanProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>(tasks[0]?.id || '');
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDuration, setNewStepDuration] = useState(15);
  const [isGeneratingBreakdown, setIsGeneratingBreakdown] = useState(false);

  const selectedTask = tasks.find(t => t.id === selectedTaskId);
  const activeTasks = tasks.filter(t => t.status !== 'completed');

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !newStepTitle.trim()) return;

    const newStep: BreakDownStep = {
      id: `step-${Date.now()}`,
      title: newStepTitle.trim(),
      durationMinutes: Number(newStepDuration),
      status: 'pending'
    };

    const currentSteps = selectedTask.breakDownSteps || [];
    onUpdateTaskSteps(selectedTask.id, [...currentSteps, newStep]);
    setNewStepTitle('');
  };

  // AI-powered decomposition of a task
  const handleAIBreakdown = async () => {
    if (!selectedTask) return;
    setIsGeneratingBreakdown(true);
    
    try {
      // Direct call to Gemini triage using our task name as a single entry brainDump
      const response = await fetch('/api/gemini/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brainDump: `I need to do this task: "${selectedTask.title}". Break it down into highly detailed concrete actionable steps that fit its total estimated time of ${selectedTask.durationMinutes} minutes.`,
          category: selectedTask.category
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch AI breakdown.');
      }

      const data = await response.json();
      if (data.tasks && data.tasks.length > 0) {
        const aiTask = data.tasks[0];
        const steps: BreakDownStep[] = (aiTask.breakDownSteps || []).map((step: any, i: number) => ({
          id: `ai-step-${Date.now()}-${i}`,
          title: step.title,
          durationMinutes: step.durationMinutes || 15,
          status: 'pending' as const
        }));

        onUpdateTaskSteps(selectedTask.id, steps);
      }
    } catch (err) {
      console.error('Error generating AI breakdown:', err);
    } finally {
      setIsGeneratingBreakdown(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-1 md:p-4 h-[calc(100vh-140px)]">
      {/* Sidebar List (4 cols) */}
      <div className="lg:col-span-4 bg-slate-900/20 border border-slate-800 rounded-2xl p-4 flex flex-col h-full overflow-hidden">
        <h3 className="text-sm font-semibold font-display text-slate-300 uppercase tracking-wider mb-4 px-2">
          Priority Queue
        </h3>

        {activeTasks.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 px-4 text-slate-400 my-auto flex flex-col items-center justify-center gap-3"
          >
            <div className="h-12 w-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-200">Priority Queue Clear</p>
              <p className="text-xs text-slate-500">You have no pending tasks in your planner backlog.</p>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-2 overflow-y-auto flex-1 pr-1">
            {activeTasks.map(task => (
              <button
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                  selectedTaskId === task.id
                    ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-200'
                    : 'bg-slate-950 border-slate-850 hover:border-slate-800 text-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold truncate">{task.title}</h4>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-mono">
                    <span>{task.durationMinutes}m</span>
                    <span>•</span>
                    <span className={
                      task.importance === 'high' ? 'text-red-400' :
                      task.importance === 'medium' ? 'text-amber-400' : 'text-slate-400'
                    }>
                      {task.importance}
                    </span>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 transition ${selectedTaskId === task.id ? 'text-indigo-400' : 'text-slate-600'}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Focus Detail view (8 cols) */}
      <div className="lg:col-span-8 flex flex-col h-full overflow-hidden">
        {selectedTask ? (
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 flex flex-col h-full overflow-hidden">
            {/* Header / Info */}
            <div className="flex justify-between items-start gap-4 border-b border-slate-800/80 pb-5">
              <div>
                <span className={`text-[10px] px-2.5 py-0.5 rounded font-medium uppercase tracking-wider ${
                  selectedTask.category === 'study' ? 'bg-indigo-500/10 text-indigo-400' :
                  selectedTask.category === 'work' ? 'bg-sky-500/10 text-sky-400' :
                  selectedTask.category === 'entrepreneur' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-emerald-500/10 text-emerald-400'
                }`}>
                  {selectedTask.category}
                </span>
                <h2 className="text-xl font-display font-bold text-slate-100 mt-2">{selectedTask.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedTask.description}</p>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xs text-slate-400 block font-mono">Deadline</span>
                <span className="text-sm font-semibold text-rose-400 font-display">
                  {new Date(selectedTask.deadline).toLocaleDateString()} at {new Date(selectedTask.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>

            {/* Breakdown Tasks Area */}
            <div className="flex-1 overflow-y-auto py-5 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-slate-300 font-display flex items-center gap-2">
                  <Play className="h-4 w-4 text-emerald-500 fill-emerald-500" />
                  Execution Action Steps
                </h3>

                <button
                  onClick={handleAIBreakdown}
                  disabled={isGeneratingBreakdown}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/25 border border-indigo-500/25 text-indigo-400 rounded-lg text-xs font-semibold transition"
                >
                  {isGeneratingBreakdown ? (
                    <>
                      <div className="h-3 w-3 border border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
                      Breaking down...
                    </>
                  ) : (
                    <>
                      <Brain className="h-3 w-3" />
                      AI Breakdown
                    </>
                  )}
                </button>
              </div>

              {/* Checklist list */}
              <div className="space-y-2">
                {!selectedTask.breakDownSteps || selectedTask.breakDownSteps.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-10 px-4 text-slate-400 border border-dashed border-slate-800 rounded-xl bg-slate-950/30 flex flex-col items-center justify-center gap-2.5"
                  >
                    <div className="h-10 w-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400">
                      <HelpCircle className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-300">No Action Steps Structured</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed max-w-xs mx-auto">
                        Decompose this task into a sequential, actionable milestone list.
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <div className="space-y-2">
                    {selectedTask.breakDownSteps.map(step => (
                      <div
                        key={step.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                          step.status === 'completed'
                            ? 'bg-slate-950/40 border-slate-900/60 text-slate-500 line-through'
                            : 'bg-slate-950 border-slate-850 text-slate-200 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => onToggleStepStatus(selectedTask.id, step.id)}
                            className={`h-5 w-5 rounded-full border flex items-center justify-center transition ${
                              step.status === 'completed'
                                ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold text-xs'
                                : 'border-slate-700 hover:border-emerald-500 text-transparent hover:text-slate-600'
                            }`}
                          >
                            ✓
                          </button>
                          <span className="text-xs font-medium">{step.title}</span>
                        </div>

                        <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
                          <Clock className="h-3 w-3" />
                          {step.durationMinutes}m
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Form to Add Step */}
            <div className="border-t border-slate-800/80 pt-4 bg-slate-900/10">
              <form onSubmit={handleAddStep} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Add custom execution step (e.g., Gather PDF sources)"
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  className="flex-1 rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                />
                
                <select
                  value={newStepDuration}
                  onChange={(e) => setNewStepDuration(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="5">5m</option>
                  <option value="15">15m</option>
                  <option value="30">30m</option>
                  <option value="45">45m</option>
                  <option value="60">60m</option>
                </select>

                <button
                  type="submit"
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-semibold transition"
                >
                  Add Step
                </button>
              </form>

              <div className="flex justify-between items-center mt-4 pt-2">
                {/* Interactive Pomodoro focus helper */}
                <PomodoroTimer defaultMinutes={selectedTask.durationMinutes} />

                <button
                  onClick={() => onToggleTaskStatus(selectedTask.id)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-semibold transition"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Task Complete
                </button>
              </div>
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-slate-950/40 border border-dashed border-slate-850 rounded-2xl p-8 flex flex-col justify-center items-center h-full text-center gap-3.5"
          >
            <div className="h-14 w-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 shadow-inner">
              <AlertCircle className="h-6 w-6 text-slate-500" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display font-semibold text-sm text-slate-200">No Active Focus Chosen</h3>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Choose a task from your priority backlog in the sidebar to begin active focus or decomposition.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
