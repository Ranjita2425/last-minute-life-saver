/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { 
  AlertCircle, 
  Clock, 
  Plus, 
  Zap, 
  Trash2, 
  CheckCircle, 
  BrainCircuit, 
  Calendar, 
  Flame, 
  Layers,
  Search,
  Filter,
  Edit3,
  ArrowUpDown,
  Pause,
  Play,
  X,
  Activity,
  ChevronDown,
  Sparkles,
  Radar,
  AlertTriangle,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import UploadAssignment from '../components/UploadAssignment';

interface DashboardProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt' | 'order'>) => void;
  onDeleteTask: (id: string) => void;
  onToggleTaskStatus: (id: string) => void;
  onUpdateTask: (updatedTask: Task) => void;
  onTriageAI: (brainDump: string, category: 'study' | 'work' | 'personal' | 'entrepreneur') => Promise<void>;
  isTriaging: boolean;
  onNavigate: (page: string) => void;
}

export default function Dashboard({
  tasks,
  onAddTask,
  onDeleteTask,
  onToggleTaskStatus,
  onUpdateTask,
  onTriageAI,
  isTriaging,
  onNavigate
}: DashboardProps) {
  const [brainDump, setBrainDump] = useState('');
  const [triageCategory, setTriageCategory] = useState<'study' | 'work' | 'personal' | 'entrepreneur'>('work');
  
  // Quick task state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'study' | 'work' | 'personal' | 'entrepreneur'>('work');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [importance, setImportance] = useState<'high' | 'medium' | 'low'>('high');
  const [duration, setDuration] = useState(30);
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('');

  // Searching, Filtering & Sorting states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterImportance, setFilterImportance] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'deadline' | 'duration' | 'name'>('priority');
  const [radarFilter, setRadarFilter] = useState<'all' | 'at_risk'>('all');
  const [selectedRescueTaskId, setSelectedRescueTaskId] = useState<string | null>(null);
  const [selectedWorkloadDayIndex, setSelectedWorkloadDayIndex] = useState<number>(0);
  const [weeklySummary, setWeeklySummary] = useState<string>('');
  const [isGeneratingSummary, setIsGeneratingSummary] = useState<boolean>(false);

  // Active Sprint Timer and Subtask expanded states
  const [activeSprintTaskId, setActiveSprintTaskId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  const activeSprintTask = tasks.find(t => t.status === 'in_progress');

  // Synchronize active sprint timer on task change
  useEffect(() => {
    if (activeSprintTask) {
      if (activeSprintTask.id !== activeSprintTaskId) {
        setActiveSprintTaskId(activeSprintTask.id);
        setElapsedSeconds(0);
      }
    } else {
      setActiveSprintTaskId(null);
      setElapsedSeconds(0);
    }
  }, [activeSprintTask, activeSprintTaskId]);

  // Tick the active session timer
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;
    if (activeSprintTask) {
      intervalId = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeSprintTask]);

  // Listen to custom apply-task-filter event from the Copilot Chatbot
  useEffect(() => {
    const handleApplyFilter = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        if (detail.category !== undefined) {
          setFilterCategory(detail.category);
        }
        if (detail.searchQuery !== undefined) {
          setSearchQuery(detail.searchQuery);
        }
      }
    };
    window.addEventListener('apply-task-filter', handleApplyFilter);
    return () => {
      window.removeEventListener('apply-task-filter', handleApplyFilter);
    };
  }, []);

  const formatSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const toggleTaskExpand = (taskId: string) => {
    setExpandedTaskIds(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const handleToggleStep = (task: Task, stepId: string) => {
    if (!task.breakDownSteps) return;
    const updatedSteps = task.breakDownSteps.map(step => {
      if (step.id === stepId) {
        const newStatus: 'pending' | 'completed' = step.status === 'completed' ? 'pending' : 'completed';
        return { ...step, status: newStatus };
      }
      return step;
    });
    onUpdateTask({ ...task, breakDownSteps: updatedSteps });
  };

  const handleCategoryFilterToggle = (cat: string) => {
    if (filterCategory === cat) {
      setFilterCategory('all');
    } else {
      setFilterCategory(cat);
    }
  };

  // Editing Task modal states
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<'study' | 'work' | 'personal' | 'entrepreneur'>('work');
  const [editDifficulty, setEditDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [editImportance, setEditImportance] = useState<'high' | 'medium' | 'low'>('high');
  const [editDuration, setEditDuration] = useState(30);
  const [editDeadlineDate, setEditDeadlineDate] = useState('');
  const [editDeadlineTime, setEditDeadlineTime] = useState('');
  const [editStatus, setEditStatus] = useState<'pending' | 'in_progress' | 'completed'>('pending');

  const activeTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  // Calculate stats
  const totalDuration = activeTasks.reduce((acc, t) => acc + t.durationMinutes, 0);
  const deadlineCountdowns = activeTasks
    .map(t => {
      const diff = new Date(t.deadline).getTime() - Date.now();
      const hoursLeft = Math.ceil(diff / (1000 * 60 * 60));
      return { task: t, hoursLeft };
    })
    .sort((a, b) => a.hoursLeft - b.hoursLeft);

  const loomingDeadlines = deadlineCountdowns.filter(c => c.hoursLeft > 0 && c.hoursLeft <= 24);
  const criticalCount = loomingDeadlines.length;

  // Workload Allocation Calculations
  const categoryTotals = {
    study: activeTasks.filter(t => t.category === 'study').reduce((sum, t) => sum + t.durationMinutes, 0),
    work: activeTasks.filter(t => t.category === 'work').reduce((sum, t) => sum + t.durationMinutes, 0),
    personal: activeTasks.filter(t => t.category === 'personal').reduce((sum, t) => sum + t.durationMinutes, 0),
    entrepreneur: activeTasks.filter(t => t.category === 'entrepreneur').reduce((sum, t) => sum + t.durationMinutes, 0),
  };
  const grandTotal = Object.values(categoryTotals).reduce((sum, v) => sum + v, 0);

  // --- WEEKLY REVIEW CALCULATIONS ---
  const weeklyCompletedTasksCount = completedTasks.length;
  const weeklyOverdueTasksCount = tasks.filter(t => t.status !== 'completed' && new Date(t.deadline).getTime() < Date.now()).length;
  const weeklyCompletionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  const weeklyLongestStreak = React.useMemo(() => {
    if (completedTasks.length === 0) return 0;
    
    // Group completed tasks by date (YYYY-MM-DD)
    const completedDates = completedTasks.map(t => {
      const d = new Date(t.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    
    const uniqueDates = Array.from(new Set(completedDates)).sort();
    if (uniqueDates.length === 0) return 0;
    
    let maxStreak = 1;
    let currentStreak = 1;
    
    for (let i = 1; i < uniqueDates.length; i++) {
      const prevDate = new Date(uniqueDates[i - 1]);
      const currDate = new Date(uniqueDates[i]);
      const diffTime = currDate.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        currentStreak++;
      } else if (diffDays > 1) {
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }
    }
    return maxStreak;
  }, [completedTasks]);

  const weeklyMostDelayedCategory = React.useMemo(() => {
    const overdueTasks = tasks.filter(t => t.status !== 'completed' && new Date(t.deadline).getTime() < Date.now());
    if (overdueTasks.length === 0) return 'None';
    
    const categoryCounts: Record<string, number> = {};
    overdueTasks.forEach(t => {
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
    });
    
    let maxCategory = 'None';
    let maxCount = 0;
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      if (count > maxCount) {
        maxCount = count;
        maxCategory = cat.charAt(0).toUpperCase() + cat.slice(1);
      }
    });
    return maxCategory;
  }, [tasks]);

  const weeklyAvgDailyWorkTime = React.useMemo(() => {
    if (tasks.length === 0) return '0m';
    const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
    const avgMinutes = Math.round(totalMinutes / 7);
    if (avgMinutes >= 60) {
      const h = Math.floor(avgMinutes / 60);
      const m = avgMinutes % 60;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${avgMinutes}m`;
  }, [tasks]);

  const handleFetchWeeklySummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const tasksSummaryList = tasks.map(t => ({
        title: t.title,
        status: t.status,
        category: t.category
      }));

      const res = await fetch('/api/gemini/weekly-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completedCount: weeklyCompletedTasksCount,
          overdueCount: weeklyOverdueTasksCount,
          completionRate: weeklyCompletionRate,
          longestStreak: weeklyLongestStreak,
          mostDelayedCategory: weeklyMostDelayedCategory,
          avgDailyWorkTime: weeklyAvgDailyWorkTime,
          tasksSummaryList
        })
      });
      
      if (!res.ok) throw new Error('Failed to generate summary');
      const data = await res.json();
      setWeeklySummary(data.summary);
    } catch (err) {
      console.error('Error generating weekly summary:', err);
      setWeeklySummary('Keep taking actions and working on your goals! Re-focus on critical tasks to boost completion.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Trigger Weekly Review Summary on Mount & Stats change
  useEffect(() => {
    handleFetchWeeklySummary();
  }, [tasks.length, completedTasks.length, weeklyLongestStreak, weeklyMostDelayedCategory, weeklyAvgDailyWorkTime]);

  // Searching, Filtering & Sorting
  const filteredActiveTasks = activeTasks
    .filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
      const matchesImportance = filterImportance === 'all' || t.importance === filterImportance;
      return matchesSearch && matchesCategory && matchesImportance;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') {
        const impMap = { high: 3, medium: 2, low: 1 };
        const diff = impMap[b.importance] - impMap[a.importance];
        if (diff !== 0) return diff;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      if (sortBy === 'deadline') {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      if (sortBy === 'duration') {
        return a.durationMinutes - b.durationMinutes;
      }
      if (sortBy === 'name') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

  // --- DEADLINE RADAR ENGINE ---
  const formatTimeRemaining = (ms: number, isOverdue: boolean) => {
    if (isOverdue) return 'Overdue';
    const totalMinutes = Math.floor(ms / (1000 * 60));
    if (totalMinutes <= 0) return 'Due now';
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
      return `${days}d ${hours}h left`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m left`;
    }
    return `${minutes}m left`;
  };

  const formatWorkRemaining = (minutes: number) => {
    if (minutes >= 60) {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return m > 0 ? `${h}h ${m}m work` : `${h}h work`;
    }
    return `${minutes}m work`;
  };

  const formatSuggestedStart = (date: Date, isOverdue: boolean, isPastSuggestedStart: boolean) => {
    if (isOverdue) return 'Past Deadline';
    
    const now = new Date();
    if (isPastSuggestedStart) {
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 60) {
        return `Should have started ${diffMins}m ago!`;
      }
      const diffHrs = Math.floor(diffMins / 60);
      const remMins = diffMins % 60;
      return remMins > 0 ? `Should have started ${diffHrs}h ${remMins}m ago!` : `Should have started ${diffHrs}h ago!`;
    }

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const isToday = date.toDateString() === now.toDateString();
    const isTomorrow = date.toDateString() === tomorrow.toDateString();
    
    const timeString = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (isToday) {
      return `Today at ${timeString}`;
    } else if (isTomorrow) {
      return `Tomorrow at ${timeString}`;
    } else {
      return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeString}`;
    }
  };

  const radarTasks = activeTasks
    .map(t => {
      const deadlineDate = new Date(t.deadline);
      const now = new Date();
      const timeRemainingMs = deadlineDate.getTime() - now.getTime();
      
      // Calculate estimated work remaining (uncompleted steps or task duration)
      const pendingSteps = t.breakDownSteps?.filter(s => s.status === 'pending') || [];
      const estimatedWorkRemainingMinutes = t.breakDownSteps && t.breakDownSteps.length > 0
        ? pendingSteps.reduce((sum, s) => sum + s.durationMinutes, 0)
        : t.durationMinutes;

      // Suggested start time = Deadline minus estimated work remaining
      const suggestedStartMs = deadlineDate.getTime() - (estimatedWorkRemainingMinutes * 60 * 1000);
      const suggestedStartDate = new Date(suggestedStartMs);

      // Number of conflicting tasks = other active tasks due before or at the same time as this task's deadline
      const conflictingTasks = activeTasks.filter(other => 
        other.id !== t.id && 
        new Date(other.deadline).getTime() <= deadlineDate.getTime()
      ).length;

      const isPastSuggestedStart = now.getTime() > suggestedStartMs;
      const isOverdue = now.getTime() > deadlineDate.getTime();
      
      let riskLevel: 'critical' | 'high' | 'medium' | 'low' = 'low';
      let riskScore = 0; // Higher means more likely to be missed

      if (isOverdue) {
        riskLevel = 'critical';
        riskScore = 1000;
      } else {
        const timeRemainingMinutes = timeRemainingMs / (1000 * 60);
        const ratio = estimatedWorkRemainingMinutes / Math.max(1, timeRemainingMinutes);
        
        if (timeRemainingMinutes <= estimatedWorkRemainingMinutes) {
          riskLevel = 'critical';
          riskScore = 500 + ratio * 100;
        } else if (isPastSuggestedStart) {
          riskLevel = 'high';
          riskScore = 200 + ratio * 50;
        } else if (timeRemainingMinutes < 180) { // < 3 hours
          riskLevel = 'high';
          riskScore = 100 + ratio * 20;
        } else if (timeRemainingMinutes < 1440) { // < 24 hours
          riskLevel = 'medium';
          riskScore = 50 + ratio * 10;
        } else {
          riskLevel = 'low';
          riskScore = ratio * 5;
        }
      }

      return {
        task: t,
        timeRemainingMs,
        estimatedWorkRemainingMinutes,
        suggestedStartDate,
        conflictingTasks,
        riskLevel,
        riskScore,
        isOverdue,
        isPastSuggestedStart
      };
    })
    // Sort tasks most likely to be missed first (highest riskScore first)
    .sort((a, b) => b.riskScore - a.riskScore);

  const atRiskRadarCount = radarTasks.filter(r => r.riskLevel === 'critical' || r.riskLevel === 'high').length;

  // --- RESCUE PLAN ENGINE ---
  const rescueCandidates = activeTasks.filter(t => {
    const diff = new Date(t.deadline).getTime() - Date.now();
    const hoursLeft = diff / (1000 * 60 * 60);
    return hoursLeft > 0 && hoursLeft <= 24;
  });

  const selectedRescueTask = rescueCandidates.find(t => t.id === selectedRescueTaskId) || rescueCandidates[0];

  const getRescuePlanItems = (task: Task) => {
    if (!task) return [];
    let steps = task.breakDownSteps || [];
    if (steps.length === 0) {
      const totalMinutes = task.durationMinutes;
      const part1 = Math.max(15, Math.round(totalMinutes * 0.3));
      const part3 = Math.max(15, Math.round(totalMinutes * 0.2));
      const part2 = Math.max(15, totalMinutes - part1 - part3);
      
      steps = [
        { id: 'rescue-step-1', title: `Research & Setup`, durationMinutes: part1, status: 'pending' },
        { id: 'rescue-step-2', title: `Implementation`, durationMinutes: part2, status: 'pending' },
        { id: 'rescue-step-3', title: `Testing & Refinement`, durationMinutes: part3, status: 'pending' }
      ];
    }
    
    const now = new Date();
    const minutes = now.getMinutes();
    const roundedMinutes = Math.ceil(minutes / 5) * 5;
    const startTime = new Date(now);
    startTime.setMinutes(roundedMinutes);
    startTime.setSeconds(0);
    startTime.setMilliseconds(0);

    let currentTime = new Date(startTime);
    return steps.map((step, index) => {
      const stepStart = new Date(currentTime);
      currentTime.setMinutes(currentTime.getMinutes() + step.durationMinutes);
      const stepEnd = new Date(currentTime);
      
      const formatTime = (d: Date) => {
        return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false });
      };
      
      return {
        id: step.id,
        title: step.title,
        durationMinutes: step.durationMinutes,
        status: step.status,
        timeBlock: `${formatTime(stepStart)}–${formatTime(stepEnd)}`,
        startTime: formatTime(stepStart),
        endTime: formatTime(stepEnd),
        index
      };
    });
  };

  const handleToggleRescueStep = (task: Task, stepId: string, stepTitle: string, durationMinutes: number) => {
    if (!task) return;
    let steps = [...(task.breakDownSteps || [])];
    if (steps.length === 0) {
      const totalMinutes = task.durationMinutes;
      const part1 = Math.max(15, Math.round(totalMinutes * 0.3));
      const part3 = Math.max(15, Math.round(totalMinutes * 0.2));
      const part2 = Math.max(15, totalMinutes - part1 - part3);
      
      steps = [
        { id: 'rescue-step-1', title: `Research & Setup`, durationMinutes: part1, status: 'pending' },
        { id: 'rescue-step-2', title: `Implementation`, durationMinutes: part2, status: 'pending' },
        { id: 'rescue-step-3', title: `Testing & Refinement`, durationMinutes: part3, status: 'pending' }
      ];
    }

    const updatedSteps = steps.map(step => {
      if (step.id === stepId || (step.id.startsWith('rescue-') && step.title === stepTitle)) {
        const newStatus: 'pending' | 'completed' = step.status === 'completed' ? 'pending' : 'completed';
        return { ...step, status: newStatus };
      }
      return step;
    });

    onUpdateTask({ ...task, breakDownSteps: updatedSteps });
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadlineDate) return;

    const combinedDeadline = `${deadlineDate}T${deadlineTime || '23:59'}:00`;

    onAddTask({
      title: title.trim(),
      description: 'Quickly added task.',
      durationMinutes: Number(duration),
      difficulty,
      importance,
      deadline: new Date(combinedDeadline).toISOString(),
      status: 'pending',
      category,
    });

    setTitle('');
    setDeadlineDate('');
    setDeadlineTime('');
  };

  const handleTriageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brainDump.trim()) return;
    await onTriageAI(brainDump, triageCategory);
    setBrainDump('');
  };

  const handleToggleInProgress = (task: Task) => {
    const nextStatus = task.status === 'in_progress' ? 'pending' : 'in_progress';
    onUpdateTask({ ...task, status: nextStatus });
  };

  const handleStartEdit = (task: Task) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditCategory(task.category);
    setEditDifficulty(task.difficulty);
    setEditImportance(task.importance);
    setEditDuration(task.durationMinutes);
    setEditStatus(task.status || 'pending');

    if (task.deadline) {
      try {
        const d = new Date(task.deadline);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        setEditDeadlineDate(`${yyyy}-${mm}-${dd}`);

        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        setEditDeadlineTime(`${hh}:${min}`);
      } catch (e) {
        setEditDeadlineDate('');
        setEditDeadlineTime('');
      }
    } else {
      setEditDeadlineDate('');
      setEditDeadlineTime('');
    }
  };

  const handleSaveEdit = () => {
    if (!editingTask || !editTitle.trim() || !editDeadlineDate) return;
    const combinedDeadline = `${editDeadlineDate}T${editDeadlineTime || '23:59'}:00`;
    
    const updated: Task = {
      ...editingTask,
      title: editTitle.trim(),
      description: editDescription.trim(),
      category: editCategory,
      difficulty: editDifficulty,
      importance: editImportance,
      durationMinutes: Number(editDuration),
      status: editStatus,
      deadline: new Date(combinedDeadline).toISOString(),
    };

    onUpdateTask(updated);
    setEditingTask(null);
  };

  return (
    <div className="space-y-8 p-1 md:p-4">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
            <span className="p-2 bg-rose-500/10 text-rose-500 rounded-xl border border-rose-500/20">
              <Zap className="h-6 w-6" />
            </span>
            Last-Minute Life Saver
          </h1>
          <p className="mt-2 text-slate-400 font-sans max-w-xl">
            A strategic workspace assistant designed to help students, professionals, and entrepreneurs conquer high-stress deadlines.
          </p>
        </div>
        
        {/* Real-time Crisis Indicator */}
        <div className={`p-4 rounded-xl border flex items-center gap-4 ${
          criticalCount > 0 
            ? 'bg-red-500/5 border-red-500/20 text-red-400' 
            : 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400'
        }`}>
          <AlertCircle className="h-8 w-8 shrink-0" />
          <div>
            <div className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-400">Urgency Status</div>
            <div className="text-sm font-display font-semibold mt-0.5">
              {criticalCount > 0 ? `${criticalCount} Looming Deadlines (<24h)` : 'Timeline Stable'}
            </div>
          </div>
        </div>
      </div>

      {/* Active Work Session Sprint Tracker */}
      <AnimatePresence>
        {activeSprintTask && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            className="overflow-hidden"
          >
            <div className="bg-gradient-to-r from-indigo-950/40 to-slate-900/60 border border-indigo-500/20 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shrink-0 relative">
                  <Play className="h-5 w-5 animate-ping absolute inset-3 opacity-30 text-indigo-400" />
                  <Play className="h-5 w-5 text-indigo-400 relative z-10" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-semibold tracking-wider text-indigo-400 uppercase flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-indigo-400 animate-pulse" />
                    Active Working Session • {activeSprintTask.category}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100 font-display mt-0.5 truncate">{activeSprintTask.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-400 font-mono">Elapsed time: <span className="text-indigo-400 font-bold font-sans text-sm">{formatSeconds(elapsedSeconds)}</span></span>
                    <span className="text-slate-600">•</span>
                    <span className="text-xs text-slate-400">Estimate: {activeSprintTask.durationMinutes}m</span>
                  </div>
                </div>
              </div>

              {/* Progress & Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 shrink-0 min-w-[280px]">
                {/* Micro progress bar */}
                <div className="flex-1">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                    <span>Progress</span>
                    <span>{Math.round(Math.min(100, ((elapsedSeconds / 60) / activeSprintTask.durationMinutes) * 100))}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${Math.min(100, ((elapsedSeconds / 60) / activeSprintTask.durationMinutes) * 100)}%` }}
                      className="bg-indigo-500 h-full transition-all duration-1000"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleToggleInProgress(activeSprintTask)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition cursor-pointer"
                    title="Pause Work Session"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTask({ ...activeSprintTask, durationMinutes: activeSprintTask.durationMinutes + 15 })}
                    className="px-3 py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700/50 transition cursor-pointer"
                    title="Extend Estimated Duration by 15 mins"
                  >
                    +15m
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTaskStatus(activeSprintTask.id)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    Complete
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bento Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Time Debt Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 hover:border-slate-700/50 transition">
          <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">Total Time Debt</span>
            <h3 className="text-2xl font-bold text-slate-100 font-display mt-0.5">
              {Math.floor(totalDuration / 60)}h {totalDuration % 60}m
            </h3>
          </div>
        </div>

        {/* Task Backlog Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 hover:border-slate-700/50 transition">
          <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-xl">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">Active Tasks</span>
            <h3 className="text-2xl font-bold text-slate-100 font-display mt-0.5">
              {activeTasks.length} / {tasks.length}
            </h3>
          </div>
        </div>

        {/* Focus Streak Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 hover:border-slate-700/50 transition">
          <div className="p-3 bg-rose-500/10 text-rose-500 rounded-xl">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">Rescues Generated</span>
            <h3 className="text-2xl font-bold text-slate-100 font-display mt-0.5">
              {Math.max(1, Math.ceil(completedTasks.length / 3))} Streak
            </h3>
          </div>
        </div>

        {/* Completion Rate Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 hover:border-slate-700/50 transition">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">Completed</span>
            <h3 className="text-2xl font-bold text-slate-100 font-display mt-0.5">
              {tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}%
            </h3>
          </div>
        </div>
      </div>

      {/* Workload Allocation Matrix */}
      {grandTotal > 0 && (
        <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-3">
            <span className="text-slate-200 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-indigo-400" />
              Workload Allocation Matrix
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Proportional distribution of {Math.floor(grandTotal / 60)}h {grandTotal % 60}m Active Debt
            </span>
          </div>
          
          <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden flex">
            {categoryTotals.study > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('study')}
                style={{ width: `${(categoryTotals.study / grandTotal) * 100}%` }}
                className={`bg-indigo-500 h-full transition-all duration-500 cursor-pointer hover:brightness-110 ${filterCategory === 'study' ? 'ring-2 ring-white ring-inset z-10 font-bold' : ''}`}
                title={`Study: ${categoryTotals.study}m (Click to filter)`}
              />
            )}
            {categoryTotals.work > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('work')}
                style={{ width: `${(categoryTotals.work / grandTotal) * 100}%` }}
                className={`bg-sky-500 h-full transition-all duration-500 cursor-pointer hover:brightness-110 ${filterCategory === 'work' ? 'ring-2 ring-white ring-inset z-10 font-bold' : ''}`}
                title={`Work: ${categoryTotals.work}m (Click to filter)`}
              />
            )}
            {categoryTotals.entrepreneur > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('entrepreneur')}
                style={{ width: `${(categoryTotals.entrepreneur / grandTotal) * 100}%` }}
                className={`bg-amber-500 h-full transition-all duration-500 cursor-pointer hover:brightness-110 ${filterCategory === 'entrepreneur' ? 'ring-2 ring-white ring-inset z-10 font-bold' : ''}`}
                title={`Entrepreneur: ${categoryTotals.entrepreneur}m (Click to filter)`}
              />
            )}
            {categoryTotals.personal > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('personal')}
                style={{ width: `${(categoryTotals.personal / grandTotal) * 100}%` }}
                className={`bg-emerald-500 h-full transition-all duration-500 cursor-pointer hover:brightness-110 ${filterCategory === 'personal' ? 'ring-2 ring-white ring-inset z-10 font-bold' : ''}`}
                title={`Personal: ${categoryTotals.personal}m (Click to filter)`}
              />
            )}
          </div>
          
          <div className="flex flex-wrap gap-4 mt-3 text-xs">
            {categoryTotals.study > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('study')}
                className={`flex items-center gap-1.5 font-medium transition text-slate-300 hover:text-white px-2.5 py-1 rounded-xl border cursor-pointer ${
                  filterCategory === 'study' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 font-semibold' : 'border-transparent bg-slate-900/10'
                }`}
              >
                <span className="h-2 w-2 bg-indigo-500 rounded-full shrink-0" />
                Study ({Math.round((categoryTotals.study / grandTotal) * 100)}%)
              </button>
            )}
            {categoryTotals.work > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('work')}
                className={`flex items-center gap-1.5 font-medium transition text-slate-300 hover:text-white px-2.5 py-1 rounded-xl border cursor-pointer ${
                  filterCategory === 'work' ? 'bg-sky-500/10 border-sky-500/30 text-sky-300 font-semibold' : 'border-transparent bg-slate-900/10'
                }`}
              >
                <span className="h-2 w-2 bg-sky-500 rounded-full shrink-0" />
                Work ({Math.round((categoryTotals.work / grandTotal) * 100)}%)
              </button>
            )}
            {categoryTotals.entrepreneur > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('entrepreneur')}
                className={`flex items-center gap-1.5 font-medium transition text-slate-300 hover:text-white px-2.5 py-1 rounded-xl border cursor-pointer ${
                  filterCategory === 'entrepreneur' ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 font-semibold' : 'border-transparent bg-slate-900/10'
                }`}
              >
                <span className="h-2 w-2 bg-amber-500 rounded-full shrink-0" />
                Entrepreneur ({Math.round((categoryTotals.entrepreneur / grandTotal) * 100)}%)
              </button>
            )}
            {categoryTotals.personal > 0 && (
              <button 
                type="button"
                onClick={() => handleCategoryFilterToggle('personal')}
                className={`flex items-center gap-1.5 font-medium transition text-slate-300 hover:text-white px-2.5 py-1 rounded-xl border cursor-pointer ${
                  filterCategory === 'personal' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-semibold' : 'border-transparent bg-slate-900/10'
                }`}
              >
                <span className="h-2 w-2 bg-emerald-500 rounded-full shrink-0" />
                Personal ({Math.round((categoryTotals.personal / grandTotal) * 100)}%)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Triage & Add */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* AI Assignment Autopilot Upload Panel */}
          <UploadAssignment onAddTask={onAddTask} />
          
          {/* AI Strategy Triage Box */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <BrainCircuit className="h-24 w-24 text-indigo-400" />
            </div>

            <div className="flex items-center gap-2 text-indigo-400 font-display font-medium text-lg mb-3">
              <BrainCircuit className="h-5 w-5" />
              AI Brain-Dump Triage
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Paste your messy thoughts, quick meeting notes, or raw task list below. Gemini will instantly organize, prioritize, and structure realistic subtasks.
            </p>

            <form onSubmit={handleTriageSubmit} className="space-y-4">
              <textarea
                value={brainDump}
                onChange={(e) => setBrainDump(e.target.value)}
                placeholder="Example: I have a massive assignment due tomorrow morning that I haven't started. Also need to study for Chemistry quiz, review pitching deck for Friday, and pay rent today..."
                rows={5}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition font-sans resize-none"
                disabled={isTriaging}
              />

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-400 font-mono">Category:</label>
                  <select
                    value={triageCategory}
                    onChange={(e: any) => setTriageCategory(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-lg py-1.5 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="study">Study</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="entrepreneur">Entrepreneur</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isTriaging || !brainDump.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-indigo-500/10 transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  {isTriaging ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" />
                      Analyze Thoughts
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Quick Task Entry */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6">
            <h3 className="text-lg font-display font-medium text-slate-200 mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Quickly Add Single Task
            </h3>
            <form onSubmit={handleQuickAdd} className="space-y-4">
              <div>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task Title (e.g. Finish chemistry lab)"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="study">Study</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="entrepreneur">Entrepreneur</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Time Needed</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="15">15 mins</option>
                    <option value="30">30 mins</option>
                    <option value="45">45 mins</option>
                    <option value="60">1 hour</option>
                    <option value="90">1.5 hours</option>
                    <option value="120">2 hours</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Deadline Time</label>
                  <input
                    type="time"
                    value={deadlineTime}
                    onChange={(e) => setDeadlineTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Importance</label>
                  <select
                    value={importance}
                    onChange={(e: any) => setImportance(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e: any) => setDifficulty(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-sm font-semibold transition cursor-pointer"
              >
                Add to List
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Deadlines & Quick List */}
        <div className="lg:col-span-7 space-y-6">
          {/* Looming Avalanche warnings */}
          {deadlineCountdowns.some(c => c.hoursLeft > 0 && c.hoursLeft <= 48) && (
            <div className="bg-amber-500/5 border border-amber-500/20 p-5 rounded-2xl">
              <h3 className="font-display font-medium text-amber-500 flex items-center gap-2 text-sm mb-3">
                <AlertCircle className="h-4 w-4" />
                LOOMING DEADLINES (Next 48 Hours)
              </h3>
              <div className="space-y-3">
                {deadlineCountdowns
                  .filter(c => c.hoursLeft > 0 && c.hoursLeft <= 48)
                  .map(({ task, hoursLeft }) => (
                    <div key={task.id} className="flex justify-between items-center text-xs border-b border-slate-800/60 pb-2 last:border-0 last:pb-0">
                      <span className="text-slate-200 font-medium truncate max-w-[200px] sm:max-w-[300px]">{task.title}</span>
                      <span className={`px-2 py-1 rounded-md font-mono ${
                        hoursLeft <= 12 ? 'bg-red-500/10 text-red-400 font-semibold' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {hoursLeft}h left
                      </span>
                    </div>
                  ))}
              </div>
              <button 
                onClick={() => onNavigate('rescue')}
                className="mt-4 text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1.5 transition cursor-pointer"
              >
                Launch Emergency AI Rescue Mode →
              </button>
            </div>
          )}

          {/* WEEKLY REVIEW WIDGET */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6" id="weekly-review-section">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/15 relative shrink-0">
                  <Activity className="h-5 w-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-slate-100 flex items-center gap-2">
                    Weekly Review
                  </h3>
                  <p className="text-[11px] text-slate-400">AI-driven summary & key productivity metrics</p>
                </div>
              </div>

              {/* Refresh / Regenerate Button */}
              <button
                type="button"
                onClick={handleFetchWeeklySummary}
                disabled={isGeneratingSummary}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:border-slate-700 bg-slate-950/40 rounded-lg transition cursor-pointer select-none disabled:opacity-50"
              >
                <Sparkles className={`h-3 w-3 text-indigo-400 ${isGeneratingSummary ? 'animate-spin' : ''}`} />
                {isGeneratingSummary ? 'Analyzing...' : 'Re-analyze'}
              </button>
            </div>

            {/* Stats Bento-Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
              {/* Completed Tasks */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-completed-tasks">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Completed</span>
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-display font-bold text-slate-100">{weeklyCompletedTasksCount}</span>
                  <span className="text-[10px] text-slate-400">tasks</span>
                </div>
              </div>

              {/* Overdue Tasks */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-overdue-tasks">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Overdue</span>
                  <AlertCircle className="h-4 w-4 text-rose-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-display font-bold text-rose-400">{weeklyOverdueTasksCount}</span>
                  <span className="text-[10px] text-slate-400">tasks</span>
                </div>
              </div>

              {/* Completion Rate */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-completion-rate">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Comp. Rate</span>
                  <Activity className="h-4 w-4 text-indigo-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-display font-bold text-indigo-400">{weeklyCompletionRate}%</span>
                  <span className="text-[10px] text-slate-400">rate</span>
                </div>
              </div>

              {/* Longest Streak */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-longest-streak">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Max Streak</span>
                  <Flame className="h-4 w-4 text-amber-500" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-display font-bold text-amber-400">{weeklyLongestStreak}</span>
                  <span className="text-[10px] text-slate-400">days</span>
                </div>
              </div>

              {/* Most Delayed Category */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-most-delayed">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Max Delayed</span>
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5 min-w-0">
                  <span className="text-sm font-display font-bold text-slate-200 truncate block w-full">{weeklyMostDelayedCategory}</span>
                </div>
              </div>

              {/* Avg Daily Work Time */}
              <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex flex-col justify-between min-h-[72px]" id="stat-avg-worktime">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Avg Daily</span>
                  <Clock className="h-4 w-4 text-sky-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-xl font-display font-bold text-sky-400">{weeklyAvgDailyWorkTime}</span>
                </div>
              </div>
            </div>

            {/* AI Summary Section */}
            <div className="bg-slate-950/60 border border-slate-850/50 p-4 rounded-xl relative overflow-hidden" id="weekly-review-ai-insight">
              <div className="absolute top-0 right-0 p-3 opacity-5 pointer-events-none">
                <Sparkles className="h-16 w-16 text-indigo-400" />
              </div>

              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-indigo-400 animate-pulse" />
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold">Gemini Performance Insight</span>
              </div>

              {isGeneratingSummary ? (
                <div className="py-2 flex items-center gap-3">
                  <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-ping" />
                  <p className="text-xs text-slate-500 animate-pulse">Running AI synthesis on your productivity data...</p>
                </div>
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  "{weeklySummary}"
                </p>
              )}
            </div>
          </div>

          {/* DEADLINE RADAR WIDGET */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/15 relative shrink-0">
                  <Radar className="h-5 w-5 animate-pulse text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-slate-100 flex items-center gap-2">
                    Deadline Radar
                  </h3>
                  <p className="text-[11px] text-slate-400">Analysing task congestion, work estimates & schedules</p>
                </div>
              </div>

              {atRiskRadarCount > 0 ? (
                <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-[10px] font-semibold bg-red-500/10 border border-red-500/20 text-red-400 font-mono uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  {atRiskRadarCount} At Risk
                </span>
              ) : (
                <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  All Safe
                </span>
              )}
            </div>

            {/* Radar Filters */}
            <div className="flex gap-2 mb-4 border-b border-slate-850 pb-4">
              <button
                type="button"
                onClick={() => setRadarFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  radarFilter === 'all'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'bg-transparent text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                All Upcoming Tasks ({radarTasks.length})
              </button>
              <button
                type="button"
                onClick={() => setRadarFilter('at_risk')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  radarFilter === 'at_risk'
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                    : 'bg-transparent text-slate-400 hover:text-red-400/80 border border-transparent'
                }`}
              >
                At Risk Only ({atRiskRadarCount})
              </button>
            </div>

            {/* Radar Task List */}
            {radarTasks.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No active tasks to analyze on the radar. Add a task to start tracking.
              </div>
            ) : radarFilter === 'at_risk' && atRiskRadarCount === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                🎉 No high-risk or critical deadlines detected right now!
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[440px] overflow-y-auto pr-1">
                {radarTasks
                  .filter(r => radarFilter === 'all' || r.riskLevel === 'critical' || r.riskLevel === 'high')
                  .map(r => {
                    const isCrit = r.riskLevel === 'critical';
                    const isHigh = r.riskLevel === 'high';
                    const isMed = r.riskLevel === 'medium';
                    
                    const borderClass = isCrit
                      ? 'border-l-4 border-red-500'
                      : isHigh
                      ? 'border-l-4 border-amber-500'
                      : isMed
                      ? 'border-l-4 border-yellow-500/80'
                      : 'border-l-4 border-emerald-500';

                    const bgClass = isCrit
                      ? 'bg-red-500/[0.02]'
                      : isHigh
                      ? 'bg-amber-500/[0.02]'
                      : 'bg-slate-950';

                    const badgeColor = isCrit
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : isHigh
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : isMed
                      ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

                    return (
                      <div
                        key={r.task.id}
                        className={`border border-slate-850 p-4 rounded-xl flex flex-col gap-3 transition hover:border-slate-800 ${borderClass} ${bgClass}`}
                      >
                        {/* Task Title & Risk Badge */}
                        <div className="flex items-start justify-between gap-3 min-w-0">
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-slate-100 truncate">{r.task.title}</h4>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mt-0.5">
                              Category: {r.task.category} • Importance: {r.task.importance}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-semibold font-mono uppercase tracking-wider border shrink-0 ${badgeColor}`}>
                            {r.riskLevel === 'critical' ? 'CRITICAL RISK' : r.riskLevel === 'high' ? 'HIGH RISK' : r.riskLevel === 'medium' ? 'MEDIUM RISK' : 'LOW RISK / SAFE'}
                          </span>
                        </div>

                        {/* Four Key Displays Grid (No Percentages) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-900/60">
                          {/* 1. Time Remaining */}
                          <div className="flex items-center gap-2 text-slate-300 min-w-0">
                            <Clock className={`h-3.5 w-3.5 shrink-0 ${r.isOverdue || isCrit ? 'text-red-400' : isHigh ? 'text-amber-400' : 'text-slate-400'}`} />
                            <span className="truncate">
                              <span className="text-slate-500">Remaining:</span> <strong className={r.isOverdue || isCrit ? 'text-red-400 font-semibold' : 'text-slate-200'}>{formatTimeRemaining(r.timeRemainingMs, r.isOverdue)}</strong>
                            </span>
                          </div>

                          {/* 2. Estimated Work Remaining */}
                          <div className="flex items-center gap-2 text-slate-300 min-w-0">
                            <Activity className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">
                              <span className="text-slate-500">Work needed:</span> <strong className="text-slate-200 font-medium">{formatWorkRemaining(r.estimatedWorkRemainingMinutes)}</strong>
                            </span>
                          </div>

                          {/* 3. Number of Conflicting Tasks */}
                          <div className="flex items-center gap-2 text-slate-300 min-w-0">
                            <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${r.conflictingTasks > 0 ? 'text-amber-500/80' : 'text-slate-400'}`} />
                            <span className="truncate">
                              <span className="text-slate-500">Conflicts:</span> <strong className={`${r.conflictingTasks > 0 ? 'text-amber-400' : 'text-slate-300'} font-medium`}>{r.conflictingTasks} overlapping</strong>
                            </span>
                          </div>

                          {/* 4. Suggested Start Time */}
                          <div className="flex items-center gap-2 text-slate-300 min-w-0">
                            <Calendar className={`h-3.5 w-3.5 shrink-0 ${r.isPastSuggestedStart ? 'text-rose-400' : 'text-slate-400'}`} />
                            <span className="truncate">
                              <span className="text-slate-500">Start window:</span> <strong className={`font-medium ${r.isPastSuggestedStart ? 'text-rose-400' : 'text-slate-200'}`}>{formatSuggestedStart(r.suggestedStartDate, r.isOverdue, r.isPastSuggestedStart)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* RESCUE PLAN WIDGET */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 bg-rose-500/10 text-rose-500 rounded-xl border border-rose-500/15 relative shrink-0">
                <ShieldAlert className="h-5 w-5 animate-pulse text-rose-500" />
              </div>
              <div>
                <h3 className="text-sm font-display font-bold text-slate-100">
                  Rescue Plan
                </h3>
                <p className="text-[11px] text-slate-400">Hour-by-hour action plan for tasks due within 24 hours</p>
              </div>
            </div>

            {rescueCandidates.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-850 rounded-xl bg-slate-950/20">
                <ShieldAlert className="h-8 w-8 mx-auto text-slate-700 mb-2" />
                <p className="font-medium text-slate-400">No imminent deadlines</p>
                <p className="text-[10px] text-slate-500 mt-1">You have no pending tasks due in the next 24 hours.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Selector for multiple candidates */}
                {rescueCandidates.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-slate-850/60 scrollbar-none">
                    {rescueCandidates.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedRescueTaskId(t.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                          selectedRescueTask?.id === t.id
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-transparent hover:border-slate-800'
                        }`}
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                )}

                {/* Target Task info */}
                {selectedRescueTask && (
                  <div className="bg-slate-950/50 border border-slate-850/60 p-4 rounded-xl space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-900 pb-3">
                      <div>
                        <span className="text-[9px] font-mono text-rose-400 uppercase tracking-wider bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/10">
                          CRITICAL TIMELINE
                        </span>
                        <h4 className="text-xs font-semibold text-slate-200 mt-1.5">{selectedRescueTask.title}</h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-2 py-1 rounded">
                        Due in {Math.max(1, Math.ceil((new Date(selectedRescueTask.deadline).getTime() - Date.now()) / (1000 * 60 * 60)))}h
                      </span>
                    </div>

                    {/* Timeline items */}
                    <div className="relative pl-6 space-y-5">
                      <div className="absolute left-2.5 top-2 bottom-2 w-[1px] bg-slate-800" />
                      
                      {getRescuePlanItems(selectedRescueTask).map((item) => {
                        const isDone = item.status === 'completed';
                        return (
                          <div key={item.id} className="relative flex items-start gap-4">
                            {/* Checkbox button */}
                            <button
                              type="button"
                              onClick={() => handleToggleRescueStep(selectedRescueTask, item.id, item.title, item.durationMinutes)}
                              className={`absolute -left-[21px] top-0.5 h-4 w-4 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                                isDone
                                  ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold text-[10px]'
                                  : 'bg-slate-950 border-slate-700 hover:border-rose-500 text-transparent hover:text-rose-400 text-[10px]'
                              }`}
                            >
                              ✓
                            </button>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                                  isDone 
                                    ? 'bg-slate-900 text-slate-500 border border-slate-850' 
                                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/10'
                                }`}>
                                  {item.timeBlock}
                                </span>
                                <span className="text-[10px] font-mono text-slate-500">
                                  {item.durationMinutes}m
                                </span>
                              </div>
                              <p className={`text-xs mt-1.5 font-medium leading-tight ${
                                isDone ? 'text-slate-500 line-through' : 'text-slate-200'
                              }`}>
                                {item.title}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* WORKLOAD MAP WIDGET */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/15 relative shrink-0">
                  <Calendar className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-slate-100 flex items-center gap-2">
                    Workload Map
                  </h3>
                  <p className="text-[11px] text-slate-400">Next 7 days schedule & hourly task allocation</p>
                </div>
              </div>

              {/* Small Legend */}
              <div className="flex items-center gap-2.5 text-[10px] font-mono">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Light
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Mod
                </span>
                <span className="flex items-center gap-1 text-rose-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Heavy
                </span>
              </div>
            </div>

            {/* 7 Days Blocks Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 mb-5">
              {Array.from({ length: 7 }).map((_, i) => {
                const now = new Date();
                const d = new Date(now);
                d.setDate(now.getDate() + i);

                // Check active workload on this day
                const dayTasks = tasks.filter(t => {
                  const tDate = new Date(t.deadline);
                  return (
                    tDate.getFullYear() === d.getFullYear() &&
                    tDate.getMonth() === d.getMonth() &&
                    tDate.getDate() === d.getDate()
                  );
                });
                const activeDayTasks = dayTasks.filter(t => t.status !== 'completed');
                const totalMinutes = activeDayTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
                const totalHours = Number((totalMinutes / 60).toFixed(1));

                let colorClass = 'bg-slate-950/80 border-slate-850 text-slate-500 hover:border-slate-800';
                
                if (totalHours > 0 && totalHours <= 2) {
                  colorClass = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/15 hover:border-emerald-500/30';
                } else if (totalHours > 2 && totalHours <= 5) {
                  colorClass = 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/15 hover:border-amber-500/30';
                } else if (totalHours > 5) {
                  colorClass = 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/15 hover:border-rose-500/30';
                }

                const isSelected = selectedWorkloadDayIndex === i;
                const activeBorderClass = isSelected 
                  ? 'ring-2 ring-indigo-500 border-indigo-500 bg-slate-900/60 shadow-lg shadow-indigo-500/5 scale-105'
                  : 'border-slate-850';

                const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Tom' : d.toLocaleDateString([], { weekday: 'short' });
                const dateLabel = d.getDate();

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedWorkloadDayIndex(i)}
                    className={`flex flex-col items-center justify-between py-2.5 px-1 rounded-xl border text-center transition cursor-pointer select-none h-20 ${colorClass} ${activeBorderClass}`}
                  >
                    <span className="text-[9px] uppercase tracking-wider font-semibold opacity-75">
                      {dayLabel}
                    </span>
                    <span className="text-sm font-display font-bold leading-none my-1">
                      {dateLabel}
                    </span>
                    <span className="text-[9px] font-mono opacity-90 font-medium">
                      {totalHours}h
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Workload List for selected Day */}
            {(() => {
              const now = new Date();
              const d = new Date(now);
              d.setDate(now.getDate() + selectedWorkloadDayIndex);
              
              const dayTasks = tasks.filter(t => {
                const tDate = new Date(t.deadline);
                return (
                  tDate.getFullYear() === d.getFullYear() &&
                  tDate.getMonth() === d.getMonth() &&
                  tDate.getDate() === d.getDate()
                );
              });

              const dayName = selectedWorkloadDayIndex === 0 
                ? 'Today' 
                : selectedWorkloadDayIndex === 1 
                ? 'Tomorrow' 
                : d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

              const activeDayTasks = dayTasks.filter(t => t.status !== 'completed');
              const totalMinutes = activeDayTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
              const totalHours = Number((totalMinutes / 60).toFixed(1));

              return (
                <div className="bg-slate-950/40 border border-slate-850/60 rounded-xl p-4">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-indigo-400 font-semibold uppercase tracking-wider">
                        Day Schedule
                      </span>
                      <h4 className="text-xs font-semibold text-slate-200 mt-0.5">{dayName}</h4>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold font-mono ${
                      totalHours === 0 ? 'bg-slate-900 text-slate-500' :
                      totalHours <= 2 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' :
                      totalHours <= 5 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10' :
                      'bg-rose-500/10 text-rose-400 border border-rose-500/10 animate-pulse'
                    }`}>
                      {totalHours === 0 ? '0 hrs scheduled' : `${totalHours}h Workload`}
                    </span>
                  </div>

                  {dayTasks.length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      🎉 Day completely clear! No tasks due.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {dayTasks.map(task => {
                        const isDone = task.status === 'completed';
                        const timeString = new Date(task.deadline).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                        
                        return (
                          <div 
                            key={task.id} 
                            className="bg-slate-950/80 border border-slate-900 p-3 rounded-lg flex items-center justify-between gap-3 hover:border-slate-800 transition"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onToggleTaskStatus(task.id)}
                                className={`h-4 w-4 rounded border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                  isDone
                                    ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold text-[10px]'
                                    : 'bg-slate-950 border-slate-700 hover:border-emerald-500 text-transparent hover:text-emerald-500 text-[10px]'
                                }`}
                              >
                                ✓
                              </button>
                              <div className="min-w-0">
                                <span className={`text-xs font-medium leading-tight block ${
                                  isDone ? 'text-slate-500 line-through' : 'text-slate-200'
                                }`}>
                                  {task.title}
                                </span>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className={`text-[9px] font-mono uppercase tracking-wider font-medium px-1 bg-slate-900 ${
                                    task.category === 'study' ? 'text-indigo-400' :
                                    task.category === 'work' ? 'text-sky-400' :
                                    task.category === 'entrepreneur' ? 'text-amber-400' :
                                    'text-emerald-400'
                                  }`}>
                                    {task.category}
                                  </span>
                                  <span className={`text-[9px] font-mono uppercase tracking-wider font-medium ${
                                    task.importance === 'high' ? 'text-rose-400' :
                                    task.importance === 'medium' ? 'text-amber-400' :
                                    'text-slate-400'
                                  }`}>
                                    {task.importance}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] font-mono text-slate-400 block">
                                Due {timeString}
                              </span>
                              <span className="text-[9px] font-mono text-slate-500 block mt-0.5">
                                {task.durationMinutes}m
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Active Tasks Backlog List */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-display font-semibold text-slate-100 flex items-center gap-2">
                <Layers className="h-5 w-5 text-slate-400" />
                Active Priority Queue
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {filteredActiveTasks.length} / {activeTasks.length} tasks matching
              </span>
            </div>

            {/* Premium Workspace Search, Filtering & Custom Sorting Controls */}
            <div className="space-y-3 mb-5 pb-5 border-b border-slate-850">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search tasks by title or notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-[11px] text-slate-400 rounded-lg py-1 px-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">All Categories</option>
                    <option value="study">Study</option>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="entrepreneur">Entrepreneur</option>
                  </select>

                  <select
                    value={filterImportance}
                    onChange={(e) => setFilterImportance(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-[11px] text-slate-400 rounded-lg py-1 px-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">All Priorities</option>
                    <option value="high">High Importance</option>
                    <option value="medium">Medium Importance</option>
                    <option value="low">Low Importance</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
                  <select
                    value={sortBy}
                    onChange={(e: any) => setSortBy(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-[11px] text-slate-400 rounded-lg py-1 px-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="priority">Sort: Priority</option>
                    <option value="deadline">Sort: Due Date</option>
                    <option value="duration">Sort: Duration</option>
                    <option value="name">Sort: Alphabetical</option>
                  </select>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {filteredActiveTasks.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="text-center py-14 px-4 bg-slate-950/40 border border-dashed border-slate-850 rounded-2xl flex flex-col items-center justify-center gap-3.5"
                >
                  <div className="h-12 w-12 bg-slate-900/60 border border-slate-800/80 rounded-full flex items-center justify-center text-slate-500 shadow-inner">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold font-display text-slate-200">No matching tasks found</h4>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                      Your filters are currently active, or your queue is completely clear of pending items.
                    </p>
                  </div>
                  
                  {(searchQuery || filterCategory !== 'all' || filterImportance !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setFilterCategory('all');
                        setFilterImportance('all');
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-indigo-400 hover:text-indigo-300 rounded-xl text-xs font-semibold border border-slate-800 hover:border-slate-700 transition cursor-pointer shadow-md animate-fade-in"
                    >
                      Reset Active Filters
                    </button>
                  )}
                </motion.div>
              ) : (
                <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {filteredActiveTasks.map(task => {
                    const isCurrentlyWorking = task.status === 'in_progress';
                    const steps = task.breakDownSteps || [];
                    const completedStepsCount = steps.filter(s => s.status === 'completed').length;
                    const totalStepsCount = steps.length;
                    const isExpanded = !!expandedTaskIds[task.id];

                    return (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex flex-col gap-3 hover:border-slate-800 transition"
                      >
                        {/* Card Top Row */}
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {/* Checkbox completes task */}
                            <button
                              onClick={() => onToggleTaskStatus(task.id)}
                              className="mt-1 h-5 w-5 rounded border border-slate-700 hover:border-emerald-500 flex items-center justify-center transition group text-transparent hover:text-emerald-500 cursor-pointer"
                            >
                              ✓
                            </button>
 
                            {/* Work Progress Play/Pause micro-interaction */}
                            <button
                              onClick={() => handleToggleInProgress(task)}
                              className={`mt-0.5 p-1 rounded-lg transition ${
                                isCurrentlyWorking 
                                  ? 'bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25' 
                                  : 'text-slate-500 hover:text-indigo-400 hover:bg-slate-900'
                              }`}
                              title={isCurrentlyWorking ? 'Pause session' : 'Start working sprint'}
                            >
                              {isCurrentlyWorking ? <Pause className="h-3.5 w-3.5 animate-pulse" /> : <Play className="h-3.5 w-3.5" />}
                            </button>
 
                            <div className="min-w-0">
                              <h4 className="text-sm font-semibold text-slate-100 truncate flex items-center flex-wrap gap-2">
                                {task.title}
                                {isCurrentlyWorking && (
                                  <span className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono uppercase tracking-wider animate-pulse">
                                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
                                    Working
                                  </span>
                                )}
                              </h4>
                              
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className={`text-[10px] px-2 py-0.5 rounded font-medium uppercase tracking-wider ${
                                  task.category === 'study' ? 'bg-indigo-500/10 text-indigo-400' :
                                  task.category === 'work' ? 'bg-sky-500/10 text-sky-400' :
                                  task.category === 'entrepreneur' ? 'bg-amber-500/10 text-amber-400' :
                                  'bg-emerald-500/10 text-emerald-400'
                                }`}>
                                  {task.category}
                                </span>
 
                                <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                                  task.importance === 'high' ? 'bg-red-500/10 text-red-400' :
                                  task.importance === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                                  'bg-slate-800 text-slate-400'
                                }`}>
                                  {task.importance} Importance
                                </span>
 
                                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {task.durationMinutes}m
                                </span>

                                {totalStepsCount > 0 && (
                                  <button
                                    onClick={() => toggleTaskExpand(task.id)}
                                    className={`text-[10px] font-mono font-semibold flex items-center gap-1 px-2 py-0.5 rounded-md border transition cursor-pointer ${
                                      isExpanded 
                                        ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300' 
                                        : 'bg-indigo-500/5 border-indigo-500/10 text-indigo-400 hover:border-indigo-500/20'
                                    }`}
                                  >
                                    {completedStepsCount}/{totalStepsCount} Steps
                                    <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
 
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleStartEdit(task)}
                              className="text-slate-500 hover:text-indigo-400 p-1 rounded hover:bg-slate-800/40 transition cursor-pointer"
                              title="Edit task parameters"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => onNavigate('active')}
                              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium px-2 py-1 rounded hover:bg-indigo-500/5 transition cursor-pointer"
                            >
                              Plan
                            </button>
                            <button
                              onClick={() => onDeleteTask(task.id)}
                              className="text-slate-500 hover:text-rose-500 p-1 rounded hover:bg-slate-800/40 transition cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Expandable Subtasks Checklist */}
                        <AnimatePresence>
                          {isExpanded && totalStepsCount > 0 && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden border-t border-slate-900/60 pt-3 mt-1 space-y-2.5 pl-9 pr-1"
                            >
                              {steps.map(step => (
                                <div key={step.id} className="flex items-center justify-between gap-3 text-xs">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStep(task, step.id)}
                                      className={`h-4 w-4 rounded border flex items-center justify-center text-[9px] font-bold transition cursor-pointer shrink-0 ${
                                        step.status === 'completed'
                                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                                          : 'border-slate-800 text-transparent hover:border-emerald-500'
                                      }`}
                                    >
                                      {step.status === 'completed' && '✓'}
                                    </button>
                                    <span className={`truncate ${step.status === 'completed' ? 'line-through text-slate-500 font-normal' : 'text-slate-300 font-medium'}`}>
                                      {step.title}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                    {step.durationMinutes}m
                                  </span>
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Sleek Dialog Backdrop for editing task */}
      <AnimatePresence>
        {editingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl relative"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
                    <Edit3 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100 font-display">Edit Task Parameters</h3>
                    <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Syncs with cloud calendars</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingTask(null)}
                  className="text-slate-400 hover:text-slate-200 p-1.5 bg-slate-800/40 rounded-lg transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form Content */}
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                {/* Title */}
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Task Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Description / Notes</label>
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition resize-none font-sans"
                  />
                </div>

                {/* Grid 1: Category & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e: any) => setEditCategory(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="study">Study</option>
                      <option value="work">Work</option>
                      <option value="personal">Personal</option>
                      <option value="entrepreneur">Entrepreneur</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Time Needed</label>
                    <select
                      value={editDuration}
                      onChange={(e) => setEditDuration(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="15">15 mins</option>
                      <option value="30">30 mins</option>
                      <option value="45">45 mins</option>
                      <option value="60">1 hour</option>
                      <option value="90">1.5 hours</option>
                      <option value="120">2 hours</option>
                      <option value="180">3 hours</option>
                      <option value="240">4 hours</option>
                    </select>
                  </div>
                </div>

                {/* Grid 2: Priority & Difficulty */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Importance</label>
                    <select
                      value={editImportance}
                      onChange={(e: any) => setEditImportance(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="low">Low Importance</option>
                      <option value="medium">Medium Importance</option>
                      <option value="high">High Importance</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Difficulty</label>
                    <select
                      value={editDifficulty}
                      onChange={(e: any) => setEditDifficulty(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>

                {/* Grid 3: Deadline */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Deadline Date</label>
                    <input
                      type="date"
                      value={editDeadlineDate}
                      onChange={(e) => setEditDeadlineDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Deadline Time</label>
                    <input
                      type="time"
                      value={editDeadlineTime}
                      onChange={(e) => setEditDeadlineTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Status Toggle */}
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Working Status</label>
                  <select
                    value={editStatus}
                    onChange={(e: any) => setEditStatus(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="pending">Pending (Backlog)</option>
                    <option value="in_progress">In Progress (Active Sprint)</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-5 border-t border-slate-800/80 bg-slate-950/40 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
