/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, Zap, Globe, Sparkles, CheckCircle } from 'lucide-react';

interface AuthScreenProps {
  onGoogleSignIn: () => void;
  onSkipAuth: () => void;
}

export default function AuthScreen({ onGoogleSignIn, onSkipAuth }: AuthScreenProps) {
  return (
    <div className="min-h-screen bg-[#05070c] bg-radial-gradient from-slate-900 via-[#05070c] to-[#05070c] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.1)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      <div className="max-w-md w-full relative">
        {/* Soft atmospheric background glow */}
        <div className="absolute -top-12 -left-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="bg-slate-900/60 border border-slate-800/80 p-8 rounded-3xl shadow-2xl relative overflow-hidden text-center space-y-6">
          {/* Logo badge */}
          <div className="mx-auto h-12 w-12 bg-gradient-to-tr from-rose-500 to-indigo-500 rounded-2xl flex items-center justify-center border border-rose-500/20 text-white font-bold text-2xl shadow-xl shadow-rose-500/10">
            Ω
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">
              Last-Minute Life Saver
            </h1>
            <p className="text-xs text-indigo-400 font-mono tracking-widest uppercase font-semibold mt-1">
              Intelligent Deadline Planner & Stress Solver
            </p>
          </div>

          <p className="text-sm text-slate-400 font-sans leading-relaxed">
            Organize, prioritize, and execute your tasks with absolute clarity before deadlines hit.
          </p>

          {/* Core Feature bullet points */}
          <div className="bg-slate-950/50 rounded-2xl p-4 text-left border border-slate-850 space-y-2.5">
            <div className="flex gap-2.5 items-start text-xs text-slate-300">
              <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><strong>Brain-Dump Triage</strong>: Convert raw thoughts into organized task checklists.</span>
            </div>
            <div className="flex gap-2.5 items-start text-xs text-slate-300">
              <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><strong>Rescue Planner</strong>: Get tactical hourly schedules to beat tight deadlines.</span>
            </div>
            <div className="flex gap-2.5 items-start text-xs text-slate-300">
              <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span><strong>Milestone Timeline</strong>: Track deadline overlaps and visualize schedule bottlenecks.</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={onGoogleSignIn}
              className="w-full py-3.5 px-4 bg-white hover:bg-slate-100 text-slate-900 font-semibold rounded-xl text-xs flex items-center justify-center gap-2.5 transition"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Sign In with Google Account
            </button>

            <button
              onClick={onSkipAuth}
              className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold rounded-xl text-xs transition"
            >
              Skip with Guest Demo Profile
            </button>
          </div>

          
        </div>
      </div>
    </div>
  );
}
