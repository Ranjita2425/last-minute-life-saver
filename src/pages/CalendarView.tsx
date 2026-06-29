/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  AlertOctagon, 
  HelpCircle, 
  ChevronLeft, 
  ChevronRight, 
  Info, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Flame, 
  Loader2, 
  Check, 
  Trash2,
  Activity,
  AlertTriangle,
  MoveRight,
  ArrowRight,
  CalendarRange
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CalendarViewProps {
  tasks: Task[];
  onUpdateTask: (task: Task) => Promise<void>;
  onUpdateTasks: (tasks: Task[]) => Promise<void>;
}

export default function CalendarView({ tasks, onUpdateTask, onUpdateTasks }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [dragOverDateStr, setDragOverDateStr] = useState<string | null>(null);

  // Auto-dismiss AI Feedback after 5 seconds
  useEffect(() => {
    if (aiFeedback) {
      const timer = setTimeout(() => {
        setAiFeedback(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [aiFeedback]);

  // Group tasks by deadline date (YYYY-MM-DD)
  const groupTasksByDate = () => {
    const groups: { [key: string]: Task[] } = {};
    
    tasks.forEach(task => {
      try {
        const dateStr = new Date(task.deadline).toISOString().split('T')[0];
        if (!groups[dateStr]) {
          groups[dateStr] = [];
        }
        groups[dateStr].push(task);
      } catch (e) {
        // Safe check
      }
    });

    return groups;
  };

  const tasksByDate = groupTasksByDate();

  // Generate days in month helper
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const numDays = new Date(year, month + 1, 0).getDate();
    
    const days: (Date | null)[] = [];
    // Padding for first day of the week
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    // Days of the month
    for (let i = 1; i <= numDays; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Change month helpers
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Check if date is today
  const isToday = (d: Date) => {
    const today = new Date();
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  };

  // Check if date has uncompleted/upcoming tasks
  const hasUpcomingTasks = (dayTasks: Task[]) => {
    return dayTasks.some(t => t.status !== 'completed');
  };

  // Get overlap counts
  const getOverlapStatus = (dayTasks: Task[]) => {
    const activeTasks = dayTasks.filter(t => t.status !== 'completed');
    return {
      hasOverlap: activeTasks.length >= 2,
      count: activeTasks.length,
      hasHighPriority: activeTasks.some(t => t.importance === 'high')
    };
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    setDragOverDateStr(dateStr);
  };

  const handleDragLeave = () => {
    setDragOverDateStr(null);
  };

  const handleDrop = async (e: React.DragEvent, targetDate: Date) => {
    e.preventDefault();
    setDragOverDateStr(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    const taskToMove = tasks.find(t => t.id === taskId);
    if (!taskToMove) return;

    // Preserve original hours and minutes from old deadline
    const oldDeadline = new Date(taskToMove.deadline);
    const updatedDeadline = new Date(targetDate);
    updatedDeadline.setHours(oldDeadline.getHours() || 23);
    updatedDeadline.setMinutes(oldDeadline.getMinutes() || 59);
    updatedDeadline.setSeconds(0);

    // 1. Update the moved task immediately in local state
    const updatedTask: Task = {
      ...taskToMove,
      deadline: updatedDeadline.toISOString()
    };
    await onUpdateTask(updatedTask);

    // 2. Trigger Gemini to automatically adjust the remaining schedule to prevent bottlenecks
    setIsAdjusting(true);
    setAiFeedback('Gemini Autopilot: Analyzing calendar workloads...');

    try {
      const response = await fetch('/api/gemini/adjust-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          movedTaskId: taskId,
          newDeadline: updatedDeadline.toISOString()
        })
      });

      if (!response.ok) throw new Error('Failed to adjust schedule');
      const data = await response.json();

      if (data.adjustments && Array.isArray(data.adjustments) && data.adjustments.length > 0) {
        // Adjust the tasks in bulk
        const updatedList = tasks.map(t => {
          if (t.id === taskId) {
            return updatedTask;
          }
          const adjustment = data.adjustments.find((a: any) => a.id === t.id);
          if (adjustment) {
            return {
              ...t,
              deadline: adjustment.deadline
            };
          }
          return t;
        });

        await onUpdateTasks(updatedList);
        setAiFeedback(`Gemini optimized schedule! Postponed/shifted ${data.adjustments.length} other task(s) to avoid cognitive bottleneck.`);
      } else {
        setAiFeedback('Gemini: Workload balanced. No secondary adjustments needed.');
      }
    } catch (error) {
      console.error('Schedule adjustment error:', error);
      setAiFeedback('Schedule updated. Gemini is currently overloaded, remaining tasks kept as-is.');
    } finally {
      setIsAdjusting(false);
    }
  };

  // Get selected day's tasks
  const getSelectedDayTasks = () => {
    if (!selectedDate) return [];
    const dateStr = selectedDate.toISOString().split('T')[0];
    return tasksByDate[dateStr] || [];
  };

  const selectedDayTasks = getSelectedDayTasks();
  const selectedDayLabel = selectedDate 
    ? (isToday(selectedDate) 
        ? 'Today' 
        : selectedDate.toLocaleDateString('default', { weekday: 'long', month: 'short', day: 'numeric' }))
    : 'Select a Day';

  return (
    <div className="space-y-6 p-1 md:p-4">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
            <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/15">
              <CalendarIcon className="h-6 w-6" />
            </span>
            Avalanche Forecast Calendar
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Drag and drop tasks to adjust deadlines. Gemini will automatically reschedule other milestones to flatten your workload.
          </p>
        </div>

        {/* Dynamic AI Status Toast */}
        <AnimatePresence mode="wait">
          {aiFeedback && (
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="bg-indigo-950/80 border border-indigo-500/30 px-4 py-2 rounded-xl flex items-center gap-2 text-xs text-indigo-300 max-w-md shadow-lg shadow-indigo-950/50"
            >
              <Sparkles className="h-4 w-4 text-indigo-400 animate-pulse shrink-0" />
              <span className="font-medium">{aiFeedback}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        {/* Loading Overlay */}
        {isAdjusting && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex flex-col items-center justify-center rounded-2xl gap-4">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col items-center shadow-2xl max-w-sm text-center">
              <Loader2 className="h-8 w-8 text-indigo-400 animate-spin mb-3" />
              <h3 className="text-sm font-semibold text-slate-200">Gemini Balance Engine</h3>
              <p className="text-xs text-slate-400 mt-1">Analyzing cascading cognitive loads and auto-rescheduling tasks...</p>
            </div>
          </div>
        )}

        {/* Calendar Grid (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/30 border border-slate-800/80 p-6 rounded-2xl relative">
          
          {/* Calendar Month Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-slate-100">
                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700/50">
                Month View
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevMonth}
                className="p-2 hover:bg-slate-800/80 rounded-xl text-slate-400 hover:text-slate-200 transition border border-slate-800/60 bg-slate-950/40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="px-2.5 py-1 text-xs font-mono text-slate-400 hover:text-slate-200 border border-slate-800/60 hover:border-slate-700 bg-slate-950/40 rounded-lg transition cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-2 hover:bg-slate-800/80 rounded-xl text-slate-400 hover:text-slate-200 transition border border-slate-800/60 bg-slate-950/40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
            {weekDays.map(d => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          {/* Month Days Grid */}
          <div className="grid grid-cols-7 gap-2">
            {days.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="aspect-square bg-slate-950/10 rounded-xl border border-transparent opacity-30" />;

              const dateStr = day.toISOString().split('T')[0];
              const dayTasks = tasksByDate[dateStr] || [];
              const todayCheck = isToday(day);
              const upcomingCheck = hasUpcomingTasks(dayTasks);
              const { hasOverlap, count: overlapCount, hasHighPriority } = getOverlapStatus(dayTasks);
              
              const isSelected = selectedDate && 
                day.getDate() === selectedDate.getDate() &&
                day.getMonth() === selectedDate.getMonth() &&
                day.getFullYear() === selectedDate.getFullYear();

              const isDragOver = dragOverDateStr === dateStr;

              // Border and styling logic
              let cardBg = 'bg-slate-950/60 border-slate-900 hover:border-slate-700';
              let textHeaderClass = 'text-slate-400';
              
              if (todayCheck) {
                cardBg = 'bg-indigo-950/20 border-indigo-500/80 hover:bg-indigo-950/30';
                textHeaderClass = 'text-indigo-400 font-bold';
              } else if (hasOverlap) {
                cardBg = hasHighPriority
                  ? 'bg-rose-950/15 border-rose-500/40 hover:bg-rose-950/20'
                  : 'bg-amber-950/15 border-amber-500/30 hover:bg-amber-950/20';
                textHeaderClass = hasHighPriority ? 'text-rose-400' : 'text-amber-400';
              } else if (upcomingCheck) {
                cardBg = 'bg-slate-950/80 border-slate-800/80 hover:border-slate-600';
                textHeaderClass = 'text-slate-200';
              }

              const selectedClass = isSelected 
                ? 'ring-2 ring-indigo-500/90 border-indigo-500 scale-[1.02]' 
                : '';

              const dragOverClass = isDragOver
                ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-950/10 scale-105 z-10'
                : '';

              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDate(day)}
                  onDragOver={(e) => handleDragOver(e, dateStr)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, day)}
                  className={`aspect-square p-2 rounded-xl border flex flex-col justify-between transition group cursor-pointer relative select-none h-28 ${cardBg} ${selectedClass} ${dragOverClass}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-mono font-medium ${textHeaderClass}`}>
                      {day.getDate()}
                    </span>

                    {/* Today Badge */}
                    {todayCheck && (
                      <span className="text-[8px] uppercase tracking-wider font-bold text-indigo-400 bg-indigo-500/10 px-1 py-0.5 rounded">
                        Today
                      </span>
                    )}

                    {/* Overlap Bottleneck Badge */}
                    {!todayCheck && hasOverlap && (
                      <span className={`flex items-center gap-0.5 text-[8px] font-mono px-1 py-0.5 rounded font-bold uppercase tracking-wider ${
                        hasHighPriority ? 'text-rose-400 bg-rose-500/10' : 'text-amber-400 bg-amber-500/10'
                      }`}>
                        <AlertTriangle className="h-2.5 w-2.5" />
                        {overlapCount} Overlap
                      </span>
                    )}

                    {/* Simple indicator dot if not today and no overlap */}
                    {!todayCheck && !hasOverlap && upcomingCheck && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" title="Upcoming deadline" />
                    )}
                  </div>

                  {/* Tiny list of draggable task capsules inside cell */}
                  <div className="mt-1 flex-1 flex flex-col gap-0.5 overflow-hidden">
                    {dayTasks.slice(0, 2).map(task => {
                      const isDone = task.status === 'completed';
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          className={`text-[9px] px-1.5 py-0.5 rounded font-medium truncate border select-none transition cursor-grab active:cursor-grabbing shrink-0 ${
                            isDone
                              ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-500/50 line-through opacity-60'
                              : task.importance === 'high'
                              ? 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/15'
                              : task.importance === 'medium'
                              ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/15'
                              : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/15'
                          }`}
                          title={`${task.title} (${task.importance} priority)`}
                        >
                          <div className="flex items-center gap-0.5 min-w-0">
                            {isDone && <Check className="h-2 w-2 text-emerald-400 shrink-0" />}
                            <span className="truncate">{task.title}</span>
                          </div>
                        </div>
                      );
                    })}
                    {dayTasks.length > 2 && (
                      <span className="text-[8px] font-mono text-slate-500 font-semibold pl-1 mt-0.5">
                        +{dayTasks.length - 2} more tasks
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drag Instruction Notice */}
          <div className="mt-4 flex items-center justify-between border-t border-slate-900 pt-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-mono text-[10px]">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Tip: Drag any task capsule and drop it on a new day to trigger Autopilot.
            </span>
            <div className="flex items-center gap-3 text-[9px] uppercase font-mono tracking-wider">
              <span className="flex items-center gap-1 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-indigo-500" /> Today
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="h-2 w-2 rounded bg-amber-500" /> Mod Bottleneck
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="h-2 w-2 rounded bg-rose-500" /> High Bottleneck
              </span>
            </div>
          </div>
        </div>

        {/* Right Pane: Selected Day Detail + Impending Bottlenecks (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Selected Day Panel */}
          <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
              <div>
                <span className="text-[9px] font-mono uppercase tracking-widest text-indigo-400 font-bold block">
                  Focused Timeline
                </span>
                <h3 className="font-display font-bold text-slate-100 text-sm mt-0.5">
                  {selectedDayLabel}
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-950/60 text-slate-400 border border-slate-850">
                {selectedDayTasks.length} {selectedDayTasks.length === 1 ? 'task' : 'tasks'}
              </span>
            </div>

            {selectedDayTasks.length === 0 ? (
              <div className="text-center py-10 px-4 bg-slate-950/20 border border-dashed border-slate-850 rounded-2xl flex flex-col items-center justify-center gap-2.5">
                <div className="h-10 w-10 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400 shadow-inner">
                  <Check className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-slate-200">Day Completely Clear</h4>
                  <p className="text-[10px] text-slate-500 max-w-[200px] mx-auto leading-relaxed">
                    No active tasks or critical milestones are scheduled for this day.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {selectedDayTasks.map(task => {
                  const isDone = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      className="bg-slate-950/80 border border-slate-900 p-3.5 rounded-xl flex items-start justify-between gap-3 hover:border-slate-800 transition group cursor-grab active:cursor-grabbing relative overflow-hidden"
                    >
                      <div className="flex gap-2.5 min-w-0">
                        {/* Checkbox */}
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateTask({
                              ...task,
                              status: isDone ? 'pending' : 'completed'
                            });
                          }}
                          className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center transition cursor-pointer shrink-0 ${
                            isDone 
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950' 
                              : 'bg-slate-900 border-slate-750 text-transparent hover:border-emerald-500 hover:text-emerald-500'
                          }`}
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </button>

                        <div className="min-w-0">
                          <span className={`text-xs font-semibold block leading-tight ${
                            isDone ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}>
                            {task.title}
                          </span>
                          
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span className={`text-[8px] font-mono uppercase font-semibold tracking-wider px-1 py-0.5 bg-slate-900 ${
                              task.category === 'study' ? 'text-indigo-400' :
                              task.category === 'work' ? 'text-sky-400' :
                              task.category === 'entrepreneur' ? 'text-amber-400' :
                              'text-emerald-400'
                            }`}>
                              {task.category}
                            </span>
                            <span className={`text-[8px] font-mono uppercase font-semibold tracking-wider ${
                              task.importance === 'high' ? 'text-rose-400' :
                              task.importance === 'medium' ? 'text-amber-400' :
                              'text-slate-500'
                            }`}>
                              {task.importance}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Details */}
                      <div className="text-right shrink-0">
                        <span className="text-[9px] font-mono text-slate-400 block">
                          {task.durationMinutes}m
                        </span>
                        <span className="text-[8px] font-mono text-slate-500 block mt-0.5 uppercase">
                          {task.difficulty}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Avalanche Warning Info block */}
          <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl">
            <h3 className="font-display font-semibold text-slate-200 text-xs flex items-center gap-2 mb-3">
              <Info className="h-4 w-4 text-indigo-400 shrink-0" />
              What is an "Avalanche Day"?
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              An <span className="text-red-400 font-semibold">Avalanche Day</span> occurs when 2 or more pending tasks overlap on the same date. Overlapping workloads trigger severe activation blocks, leading to task avoidance.
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed mt-2 border-t border-slate-900/50 pt-2">
              <strong>Drag & Drop</strong> any card here onto a lighter day cell to distribute weight. Gemini will auto-adjust the remaining schedule to accommodate!
            </p>
          </div>

          {/* Impending Bottlenecks list */}
          <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl">
            <h3 className="font-display font-bold text-slate-200 text-xs flex items-center gap-1.5 mb-3.5">
              <AlertOctagon className="h-4 w-4 text-rose-400" />
              Forecasting Bottlenecks
            </h3>
            
            <div className="space-y-4">
              {Object.entries(tasksByDate)
                .filter(([_, dayTasks]) => getOverlapStatus(dayTasks).hasOverlap)
                .map(([dateStr, dayTasks]) => {
                  const d = new Date(dateStr);
                  const formattedDate = d.toLocaleDateString('default', { month: 'short', day: 'numeric', weekday: 'short' });
                  const isPast = d.getTime() < new Date().setHours(0,0,0,0);
                  
                  return (
                    <div key={dateStr} className={`border-l-2 pl-3 py-1 space-y-1.5 ${isPast ? 'border-slate-700' : 'border-rose-500/50'}`}>
                      <div className="flex items-center justify-between">
                        <h4 className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">{formattedDate}</h4>
                        <span className="text-[9px] font-mono text-rose-400 bg-rose-500/5 px-1 py-0.5 rounded">
                          {dayTasks.filter(t => t.status !== 'completed').length} Tasks Overlap
                        </span>
                      </div>
                      <div className="space-y-1">
                        {dayTasks.filter(t => t.status !== 'completed').map(task => (
                          <div key={task.id} className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                            <span className="h-1 w-1 bg-rose-400 rounded-full shrink-0" />
                            <span className="truncate">{task.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

              {!Object.entries(tasksByDate).some(([_, dayTasks]) => getOverlapStatus(dayTasks).hasOverlap) && (
                <div className="text-center py-6 px-4 bg-slate-950/20 border border-dashed border-slate-850 rounded-xl flex flex-col items-center justify-center gap-2">
                  <span className="text-sm">🌈</span>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-slate-300">Clear Skies Forecasted</p>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      No cognitive bottlenecks or overlapping milestones detected in your current view.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
