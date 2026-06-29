/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Sparkles, Clock, Calendar, HelpCircle, Edit3, Trash2, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, BreakDownStep } from '../types';

interface UploadAssignmentProps {
  onAddTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt' | 'order'>) => void;
}

interface ExtractedAssignment {
  title: string;
  deadline: string; // ISO 8601 string
  importantInstructions: string;
  durationMinutes: number;
  difficulty: 'easy' | 'medium' | 'hard';
  importance: 'high' | 'medium' | 'low';
  breakDownSteps: { title: string; durationMinutes: number }[];
}

const LOADING_STEPS = [
  'Establishing secure file stream...',
  'Sifting through syllabus criteria and instructions...',
  'Gemini is decoding assignment complexities...',
  'Extracting core subtasks and milestones...',
  'Formulating optimal duration estimates...',
  'Rendering dynamic workload map...'
];

export default function UploadAssignment({ onAddTask }: UploadAssignmentProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedAssignment | null>(null);
  
  // Editable states for preview
  const [editTitle, setEditTitle] = useState('');
  const [editDeadlineDate, setEditDeadlineDate] = useState('');
  const [editDeadlineTime, setEditDeadlineTime] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [editDuration, setEditDuration] = useState(60);
  const [editCategory, setEditCategory] = useState<'study' | 'work' | 'personal' | 'entrepreneur'>('study');
  const [editDifficulty, setEditDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [editImportance, setEditImportance] = useState<'high' | 'medium' | 'low'>('high');
  const [editSteps, setEditSteps] = useState<{ title: string; durationMinutes: number }[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startLoadingAnimation = () => {
    setLoadingStepIndex(0);
    if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
    loadingIntervalRef.current = setInterval(() => {
      setLoadingStepIndex(prev => (prev + 1) % LOADING_STEPS.length);
    }, 2800);
  };

  const stopLoadingAnimation = () => {
    if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current);
      loadingIntervalRef.current = null;
    }
  };

  const processFile = async (selectedFile: File) => {
    const allowedExtensions = ['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png'];
    const fileExt = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    
    if (!allowedExtensions.includes(fileExt)) {
      setError('Unsupported file type. Please upload a PDF, DOCX, TXT, JPG, or PNG.');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setIsAnalyzing(true);
    startLoadingAnimation();

    try {
      // Read file and convert to base64
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(selectedFile);
        reader.onload = () => {
          const result = reader.result as string;
          // Extract the raw base64 string from data URL
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = error => reject(error);
      });

      const response = await fetch('/api/gemini/analyze-assignment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileData: base64Data,
          mimeType: selectedFile.type || getMimeTypeByExtension(fileExt),
          fileName: selectedFile.name,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Server returned an error processing your assignment.');
      }

      const data = await response.json();
      if (!data.assignment) {
        throw new Error('Could not parse assignment data from Gemini response.');
      }

      const assignment: ExtractedAssignment = data.assignment;
      setExtractedData(assignment);

      // Initialize preview form states
      setEditTitle(assignment.title || selectedFile.name.split('.')[0]);
      setEditInstructions(assignment.importantInstructions || '');
      setEditDuration(assignment.durationMinutes || 90);
      setEditDifficulty(assignment.difficulty || 'medium');
      setEditImportance(assignment.importance || 'high');
      setEditSteps(assignment.breakDownSteps || []);
      
      // Parse ISO deadline string to separate date and time input values
      if (assignment.deadline) {
        try {
          const dateObj = new Date(assignment.deadline);
          const yyyy = dateObj.getFullYear();
          const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
          const dd = String(dateObj.getDate()).padStart(2, '0');
          setEditDeadlineDate(`${yyyy}-${mm}-${dd}`);
          
          const hh = String(dateObj.getHours()).padStart(2, '0');
          const min = String(dateObj.getMinutes()).padStart(2, '0');
          setEditDeadlineTime(`${hh}:${min}`);
        } catch (e) {
          setDefaultDeadline();
        }
      } else {
        setDefaultDeadline();
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while connecting to the assignment parser.');
      setFile(null);
    } finally {
      setIsAnalyzing(false);
      stopLoadingAnimation();
    }
  };

  const getMimeTypeByExtension = (ext: string): string => {
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'txt': return 'text/plain';
      case 'jpg':
      case 'jpeg': return 'image/jpeg';
      case 'png': return 'image/png';
      default: return 'application/octet-stream';
    }
  };

  const setDefaultDeadline = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getDate()).padStart(2, '0');
    setEditDeadlineDate(`${yyyy}-${mm}-${dd}`);
    setEditDeadlineTime('12:00');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleSave = () => {
    if (!editTitle.trim()) return;

    const combinedDeadline = `${editDeadlineDate}T${editDeadlineTime || '23:59'}:00`;
    const deadlineISO = new Date(combinedDeadline).toISOString();

    // Map editable breakdown steps to proper shape
    const finalSteps: BreakDownStep[] = editSteps.map((step, idx) => ({
      id: `step-${Date.now()}-${idx}`,
      title: step.title,
      durationMinutes: step.durationMinutes,
      status: 'pending'
    }));

    onAddTask({
      title: editTitle.trim(),
      description: editInstructions.trim(),
      durationMinutes: Number(editDuration),
      difficulty: editDifficulty,
      importance: editImportance,
      deadline: deadlineISO,
      status: 'pending',
      category: editCategory,
      breakDownSteps: finalSteps
    });

    // Reset everything
    setFile(null);
    setExtractedData(null);
    setError(null);
  };

  const handleAddStep = () => {
    setEditSteps([...editSteps, { title: 'New milestone step', durationMinutes: 15 }]);
  };

  const handleRemoveStep = (index: number) => {
    setEditSteps(editSteps.filter((_, i) => i !== index));
  };

  const handleUpdateStepTitle = (index: number, newTitle: string) => {
    setEditSteps(editSteps.map((s, i) => i === index ? { ...s, title: newTitle } : s));
  };

  const handleUpdateStepDuration = (index: number, mins: number) => {
    setEditSteps(editSteps.map((s, i) => i === index ? { ...s, durationMinutes: mins } : s));
  };

  return (
    <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden" id="upload-assignment-container">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-display font-medium text-indigo-400 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-rose-500 animate-pulse" />
            Smart Inbox
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload any PDF, DOCX, TXT, JPG, or PNG. Gemini will automatically extract the task title, deadline, important instructions, estimated effort, and suggest subtasks.
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* State 1: Default Upload Area */}
        {!file && !isAnalyzing && !extractedData && (
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition flex flex-col items-center justify-center cursor-pointer ${
              dragActive 
                ? 'border-rose-500/50 bg-rose-500/5' 
                : 'border-slate-800 hover:border-slate-700/60 bg-slate-950/40'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={onButtonClick}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
              onChange={handleFileChange}
            />
            
            <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-full text-indigo-400 mb-4 animate-bounce">
              <UploadCloud className="h-8 w-8" />
            </div>

            <p className="text-sm font-medium text-slate-300">
              Drag & drop file here, or <span className="text-indigo-400 font-semibold hover:underline">browse files</span>
            </p>
            <p className="text-xs text-slate-500 mt-1.5 font-mono">
              Supports PDF, DOCX, TXT, JPG, PNG
            </p>

            {error && (
              <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2 justify-center max-w-md">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </motion.div>
        )}

        {/* State 2: Reading / Analyzing Screen */}
        {isAnalyzing && (
          <motion.div
            key="analyzing-zone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="border border-indigo-500/20 bg-slate-950/60 rounded-xl p-8 text-center flex flex-col items-center justify-center min-h-[220px]"
          >
            <div className="relative mb-6">
              <div className="h-12 w-12 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-rose-400 animate-pulse" />
              </div>
            </div>

            <h4 className="text-sm font-semibold text-slate-100 font-display">
              Running Gemini Autopilot Analysis...
            </h4>
            
            <div className="h-6 overflow-hidden mt-2 max-w-xs">
              <AnimatePresence mode="popLayout">
                <motion.p
                  key={loadingStepIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="text-xs text-slate-400 font-mono"
                >
                  {LOADING_STEPS[loadingStepIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* State 3: Analysis Result & Edit Preview */}
        {extractedData && (
          <motion.div
            key="preview-zone"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-4 border border-indigo-500/20 bg-slate-950/80 rounded-xl p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-900 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 font-mono uppercase tracking-wider">AI Extracted Structure</h4>
                  <p className="text-[10px] text-slate-500 font-mono">{file?.name}</p>
                </div>
              </div>
              
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setExtractedData(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-300 font-mono underline cursor-pointer"
              >
                Reset / Cancel
              </button>
            </div>

            {/* Title field */}
            <div>
              <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Extracted Title</label>
              <div className="relative">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
            </div>

            {/* Instruction block */}
            <div>
              <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Key Instructions & Guidelines</label>
              <textarea
                value={editInstructions}
                onChange={(e) => setEditInstructions(e.target.value)}
                rows={3}
                className="w-full rounded-lg bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-sans resize-none"
              />
            </div>

            {/* Deadline & Settings Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-slate-500" />
                  Target Date
                </label>
                <input
                  type="date"
                  value={editDeadlineDate}
                  onChange={(e) => setEditDeadlineDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-500" />
                  Target Time
                </label>
                <input
                  type="time"
                  value={editDeadlineTime}
                  onChange={(e) => setEditDeadlineTime(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Category & Time Debt Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Category</label>
                <select
                  value={editCategory}
                  onChange={(e: any) => setEditCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="study">Study</option>
                  <option value="work">Work</option>
                  <option value="personal">Personal</option>
                  <option value="entrepreneur">Entrepreneur</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Time Effort</label>
                <select
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="30">30m (Quick)</option>
                  <option value="60">1h (Medium)</option>
                  <option value="90">1.5h</option>
                  <option value="120">2h (Looming)</option>
                  <option value="180">3h (Deep)</option>
                  <option value="240">4h (Complex)</option>
                  <option value="300">5h (Intense)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-1">Importance</label>
                <select
                  value={editImportance}
                  onChange={(e: any) => setEditImportance(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300 rounded-lg p-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            {/* Extracted Milestone Breakdown steps */}
            <div className="space-y-2 pt-2 border-t border-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-400 font-bold">
                  Extracted Action Milestones ({editSteps.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="text-[10px] font-mono text-slate-400 hover:text-indigo-400 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add Step
                </button>
              </div>

              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {editSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-850">
                    <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0 w-4">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => handleUpdateStepTitle(idx, e.target.value)}
                      className="bg-transparent text-xs text-slate-200 focus:outline-none w-full"
                    />
                    <select
                      value={step.durationMinutes}
                      onChange={(e) => handleUpdateStepDuration(idx, Number(e.target.value))}
                      className="bg-slate-950 border border-slate-800 text-[10px] text-slate-400 rounded p-1 focus:outline-none shrink-0"
                    >
                      <option value="10">10m</option>
                      <option value="15">15m</option>
                      <option value="30">30m</option>
                      <option value="45">45m</option>
                      <option value="60">1h</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(idx)}
                      className="text-slate-500 hover:text-rose-400 p-0.5"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSave}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg transition mt-2 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save & Schedule Task
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
