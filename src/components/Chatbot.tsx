/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles, Bot, User, Check, RefreshCw, Calendar, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task } from '../types';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface ChatbotProps {
  tasks: Task[];
  onUpdateTasks: (updatedTasks: Task[]) => Promise<void>;
  onNavigate: (page: string) => void;
}

export default function Chatbot({ tasks, onUpdateTasks, onNavigate }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hey! I am your Life Saver AI Copilot. I have direct access to your task list. Ask me anything, or try one of these suggestions below!" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', text };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          tasks,
          history: messages.slice(1) // skip initial greeting
        })
      });

      if (!response.ok) {
        throw new Error('Could not connect to AI Copilot.');
      }

      const data = await response.json();
      
      const assistantMessage: Message = {
        role: 'model',
        text: data.reply || "I didn't quite get that. Let me know if you want me to plan your day!"
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Check for adjustments (rescheduling)
      if (data.adjustments && Array.isArray(data.adjustments) && data.adjustments.length > 0) {
        const adjustedTasks: Task[] = [];
        data.adjustments.forEach((adj: { id: string; deadline: string }) => {
          const target = tasks.find(t => t.id === adj.id);
          if (target) {
            adjustedTasks.push({ ...target, deadline: adj.deadline });
          }
        });

        if (adjustedTasks.length > 0) {
          await onUpdateTasks(adjustedTasks);
          showToast(`Autopilot: Successfully rescheduled ${adjustedTasks.length} task(s)!`);
        }
      }

      // Check for filters
      if (data.filter) {
        const { category, searchQuery } = data.filter;
        if (category || searchQuery) {
          onNavigate('dashboard');
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('apply-task-filter', {
              detail: { category, searchQuery }
            }));
            showToast(`Applied active task filters!`);
          }, 150);
        }
      }

    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: "Sorry, I am having trouble connecting to my strategist backend. Please make sure your Gemini API key is valid."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = [
    "What should I do first today?",
    "Can I finish everything before Friday?",
    "Reschedule tomorrow.",
    "Show only assignment-related tasks."
  ];

  return (
    <>
      {/* Floating Chat Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          id="chatbot-trigger-btn"
          onClick={() => setIsOpen(!isOpen)}
          className={`h-14 w-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl border cursor-pointer group relative ${
            isOpen 
              ? 'bg-slate-800 border-slate-700 text-slate-100 scale-95' 
              : 'bg-slate-900 border-indigo-500/30 text-indigo-400 hover:text-indigo-300 hover:scale-105 shadow-[0_0_15px_rgba(99,102,241,0.15)]'
          }`}
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <>
              <Sparkles className="h-6 w-6 animate-pulse group-hover:rotate-12 transition-transform" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
            </>
          )}
        </button>
      </div>

      {/* Slide-out Sidebar Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="chatbot-panel"
            initial={{ opacity: 0, x: 100, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-24 right-6 z-40 w-[420px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[calc(100vh-8rem)] bg-slate-950/95 border border-slate-800/90 rounded-2xl flex flex-col shadow-2xl backdrop-blur-xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-800 bg-slate-900/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gradient-to-tr from-indigo-500/10 to-rose-500/10 rounded-lg border border-indigo-500/10 text-indigo-400">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 font-display">Life Saver AI Copilot</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Syncing with Live Tasks</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMessages([
                      { role: 'model', text: "Hey! I am your Life Saver AI Copilot. I have direct access to your task list. Ask me anything, or try one of these suggestions below!" }
                    ]);
                  }}
                  title="Clear chat history"
                  className="p-1.5 hover:bg-slate-800/40 text-slate-500 hover:text-slate-300 rounded-lg transition"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-slate-800/40 text-slate-500 hover:text-slate-300 rounded-lg transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Message Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
              {messages.map((msg, index) => {
                const isAI = msg.role === 'model';
                return (
                  <div
                    key={index}
                    className={`flex gap-3 max-w-[85%] ${isAI ? 'self-start' : 'self-end flex-row-reverse ml-auto'}`}
                  >
                    <div className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center border text-xs ${
                      isAI 
                        ? 'bg-slate-900 border-slate-850 text-indigo-400' 
                        : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
                    }`}>
                      {isAI ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    </div>

                    <div className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                      isAI 
                        ? 'bg-slate-900/40 border border-slate-900 text-slate-200' 
                        : 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white'
                    }`}>
                      <div className="prose prose-invert prose-xs max-w-none">
                        {msg.text.split('\n').map((line, lIndex) => (
                          <p key={lIndex} className="mb-1 last:mb-0">{line}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex gap-3 max-w-[85%] self-start">
                  <div className="h-8 w-8 rounded-lg shrink-0 bg-slate-900 border border-slate-850 text-indigo-400 flex items-center justify-center">
                    <Bot className="h-4 w-4 animate-pulse" />
                  </div>
                  <div className="bg-slate-900/20 border border-slate-900/40 rounded-2xl p-3 text-xs text-slate-400 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                    </div>
                    <span>Consulting calendar forecast...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestions list */}
            {messages.length === 1 && !isLoading && (
              <div className="px-4 pb-2 pt-1 border-t border-slate-900 bg-slate-950/40">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block mb-2 font-semibold">Suggested Prompts</span>
                <div className="flex flex-col gap-1.5">
                  {suggestions.map((sug, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(sug)}
                      className="text-left px-3 py-2 bg-slate-900/40 hover:bg-indigo-500/10 border border-slate-850/80 hover:border-indigo-500/20 rounded-xl text-xs text-slate-300 hover:text-indigo-200 transition cursor-pointer flex items-center gap-2 font-medium"
                    >
                      <Sparkles className="h-3 w-3 text-indigo-400" />
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Form */}
            <div className="p-3 border-t border-slate-900 bg-slate-950">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(input);
                }}
                className="relative flex items-center"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about priority order, Friday schedule, etc..."
                  className="w-full pl-4 pr-12 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition font-sans"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="absolute right-2 p-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 disabled:opacity-40 text-white rounded-lg transition cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 right-6 z-50 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 border border-emerald-500/20 text-white rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold"
          >
            <Check className="h-4 w-4 bg-white/10 rounded-full p-0.5" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
