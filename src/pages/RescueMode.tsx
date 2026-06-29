/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Task, EmergencyPlan, ScheduleItem } from '../types';
import { ShieldAlert, Zap, Clock, Smile, Sparkles, BookOpen, VolumeX, ListTodo, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RescueModeProps {
  tasks: Task[];
  activePlan: EmergencyPlan | null;
  onGeneratePlan: (panicLevel: 'low' | 'medium' | 'high' | 'extreme', hours: number) => Promise<void>;
  isGeneratingPlan: boolean;
  onToggleScheduleItem: (itemId: string) => void;
}

export default function RescueMode({
  tasks,
  activePlan,
  onGeneratePlan,
  isGeneratingPlan,
  onToggleScheduleItem
}: RescueModeProps) {
  const [panicLevel, setPanicLevel] = useState<'low' | 'medium' | 'high' | 'extreme'>('high');
  const [hoursLeft, setHoursLeft] = useState<number>(4);

  const activeTasks = tasks.filter(t => t.status !== 'completed');

  const handleRescueTrigger = async () => {
    await onGeneratePlan(panicLevel, hoursLeft);
  };

  // Status mapping for visual styles
  const panicStyles = {
    low: { bg: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400', label: 'Low Urgency', ring: 'indigo' },
    medium: { bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400', label: 'Medium Pressure', ring: 'amber' },
    high: { bg: 'bg-orange-500/10 border-orange-500/20 text-orange-400', label: 'High Stress', ring: 'orange' },
    extreme: { bg: 'bg-red-500/15 border-red-500/30 text-red-400 animate-pulse', label: 'Critical Panic', ring: 'red' },
  };

  return (
    <div className="space-y-8 p-1 md:p-4">
      {/* Header */}
      <div className="border-b border-slate-800 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
          <span className="p-2 bg-rose-500/10 text-rose-500 rounded-xl border border-rose-500/20">
            <ShieldAlert className="h-6 w-6" />
          </span>
          Emergency Rescue Planner
        </h1>
        <p className="mt-2 text-slate-400 font-sans max-w-xl">
          Conquer high-stress deadlines. Define your stress level and available working hours to receive a curated, tactical hourly schedule.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Control Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/40 border border-slate-800/85 p-6 rounded-2xl space-y-6">
            <h3 className="text-lg font-display font-medium text-slate-200">Rescue Configuration</h3>
            
            {/* Panic level dial */}
            <div className="space-y-2">
              <label className="text-xs uppercase font-mono tracking-wider text-slate-400">Current Anxiety State</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'extreme'] as const).map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPanicLevel(level)}
                    className={`p-3 rounded-xl border text-xs font-semibold capitalize transition ${
                      panicLevel === level
                        ? level === 'low' ? 'bg-indigo-600 border-indigo-500 text-white' :
                          level === 'medium' ? 'bg-amber-600 border-amber-500 text-white' :
                          level === 'high' ? 'bg-orange-600 border-orange-500 text-white shadow-lg' :
                          'bg-red-600 border-red-500 text-white shadow-lg'
                        : 'bg-slate-950 border-slate-850 hover:border-slate-800 text-slate-400'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Hours selection */}
            <div className="space-y-2">
              <label className="text-xs uppercase font-mono tracking-wider text-slate-400">Hours Available For Work</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={hoursLeft}
                  onChange={(e) => setHoursLeft(Number(e.target.value))}
                  className="flex-1 accent-indigo-500 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
                />
                <span className="text-xl font-bold font-display text-slate-100 shrink-0 w-16 text-right">
                  {hoursLeft} hours
                </span>
              </div>
            </div>

            {/* Active task counter warning */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold font-display text-slate-200 uppercase tracking-wider">Queue Assessment</h4>
                <p className="text-xs text-slate-400 mt-1">
                  You have <span className="font-semibold text-slate-100">{activeTasks.length} pending tasks</span> totaling {activeTasks.reduce((acc, t) => acc + t.durationMinutes, 0)} minutes of estimated work. Gemini will strategically filter if this exceeds your {hoursLeft} hours.
                </p>
              </div>
            </div>

            {/* Trigger Button */}
            <button
              onClick={handleRescueTrigger}
              disabled={isGeneratingPlan || activeTasks.length === 0}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGeneratingPlan ? (
                <>
                  <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Formulating Rescue Plan...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  Generate Rescue Schedule
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Output Column (7 cols) */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {activePlan ? (
              <motion.div
                key={activePlan.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                {/* Empathetic AI Response / Advice Panel */}
                <div className={`p-5 rounded-2xl border ${panicStyles[activePlan.panicLevel].bg} flex gap-4`}>
                  <Smile className="h-6 w-6 shrink-0 mt-0.5 text-slate-300" />
                  <div>
                    <h3 className="font-display font-medium text-slate-200 text-sm">Emergency AI Advisor</h3>
                    <p className="text-xs text-slate-300 mt-2 font-sans italic leading-relaxed">
                      "{activePlan.advice}"
                    </p>
                  </div>
                </div>

                {/* Tactical Focus Hack */}
                <div className="p-5 rounded-2xl border border-indigo-500/10 bg-indigo-500/5 flex gap-4">
                  <Sparkles className="h-6 w-6 shrink-0 mt-0.5 text-indigo-400" />
                  <div>
                    <h3 className="font-display font-medium text-indigo-300 text-sm">Tactical Emergency Focus Hack</h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {activePlan.focusTip}
                    </p>
                  </div>
                </div>

                {/* Timeline */}
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-6">
                  <h3 className="text-sm font-semibold font-display text-slate-300 uppercase tracking-wider mb-6 flex items-center gap-2">
                    <ListTodo className="h-4 w-4" />
                    Hourly Emergency Blueprint
                  </h3>

                  <div className="relative border-l-2 border-slate-800 ml-4 pl-6 space-y-6">
                    {activePlan.items.map((item) => (
                      <div key={item.id} className="relative">
                        
                        {/* Bullet circle */}
                        <button
                          onClick={() => onToggleScheduleItem(item.id)}
                          className={`absolute -left-10 top-0.5 h-7 w-7 rounded-full border-2 flex items-center justify-center transition-all ${
                            item.isCompleted
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold'
                              : item.isBreak
                              ? 'bg-sky-500/10 border-sky-500/50 hover:bg-sky-500 text-sky-400 hover:text-slate-950'
                              : 'bg-slate-950 border-slate-700 hover:border-indigo-500 text-transparent hover:text-indigo-400'
                          }`}
                        >
                          ✓
                        </button>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-500">
                              {item.startTime} - {item.endTime}
                            </span>
                            <h4 className={`text-sm font-semibold mt-0.5 ${
                              item.isCompleted ? 'text-slate-500 line-through' : 'text-slate-200'
                            }`}>
                              {item.taskTitle}
                            </h4>
                          </div>

                          <span className={`text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-md self-start sm:self-center ${
                            item.isBreak ? 'bg-sky-500/10 text-sky-400' : 'bg-indigo-500/10 text-indigo-400'
                          }`}>
                            {item.isBreak ? 'Break / Breathe' : 'Focus Zone'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-slate-950/40 border border-dashed border-slate-850 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3.5 h-[400px]"
              >
                <div className="h-14 w-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 shadow-inner">
                  <ShieldAlert className="h-6 w-6 text-indigo-500/80" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display font-semibold text-sm text-slate-200">AI Rescue Planner Standby</h3>
                  <p className="text-xs text-slate-400 max-w-sm leading-relaxed mx-auto">
                    Configure your panic thresholds and available working hours in the panel to authorize the <strong className="text-rose-500">Emergency Rescue Protocol</strong>.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
