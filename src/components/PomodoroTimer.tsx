/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface PomodoroTimerProps {
  defaultMinutes?: number;
}

export default function PomodoroTimer({ defaultMinutes = 25 }: PomodoroTimerProps) {
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [breathingStep, setBreathingStep] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Sync with defaultMinutes when task changes
  useEffect(() => {
    setMinutes(defaultMinutes);
    setSeconds(0);
    setIsActive(false);
    setIsBreak(false);
  }, [defaultMinutes]);

  // Breathing Guide Loop for stress relief during Focus Break
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setBreathingStep(prev => {
        if (prev === 'inhale') return 'hold';
        if (prev === 'hold') return 'exhale';
        return 'inhale';
      });
    }, 4000); // 4 seconds per breathing phase

    return () => clearInterval(interval);
  }, [isActive]);

  // Play a soft synthetic completion sound using web audio API to avoid missing file dependencies
  const playBeep = (freq = 440, duration = 0.2) => {
    if (isMuted) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Silent catch if audio context is blocked
    }
  };

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            // Timer finished!
            playBeep(880, 0.4);
            setTimeout(() => playBeep(1100, 0.6), 150);
            
            if (!isBreak) {
              setIsBreak(true);
              setMinutes(5); // 5 min break
            } else {
              setIsBreak(false);
              setMinutes(defaultMinutes);
            }
            setIsActive(false);
          } else {
            setMinutes(minutes - 1);
            setSeconds(59);
          }
        } else {
          setSeconds(seconds - 1);
        }
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, minutes, seconds, isBreak, defaultMinutes]);

  const toggleTimer = () => {
    // Resume audio context if locked
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    setIsActive(!isActive);
    playBeep(660, 0.1);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsBreak(false);
    setMinutes(defaultMinutes);
    setSeconds(0);
    playBeep(330, 0.1);
  };

  return (
    <div className="flex items-center gap-3.5 bg-slate-950/60 border border-slate-850 p-2.5 px-4 rounded-xl">
      <div className="flex flex-col text-left">
        <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 font-bold flex items-center gap-1">
          <Sparkles className="h-2.5 w-2.5 text-indigo-400 animate-pulse" />
          {isBreak ? 'Deep Break Breathe' : 'Triage Sprint'}
        </span>
        <span className="text-sm font-bold font-mono text-slate-100">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
      </div>

      <div className="flex items-center gap-1 border-l border-slate-800/80 pl-3">
        <button
          type="button"
          onClick={toggleTimer}
          className={`p-1.5 rounded-lg transition ${
            isActive ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
          }`}
          title={isActive ? 'Pause Interval' : 'Start Interval'}
        >
          {isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          className="p-1.5 bg-slate-900/50 hover:bg-slate-800/80 text-slate-400 rounded-lg transition"
          title="Reset timer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          className="p-1.5 bg-slate-900/50 hover:bg-slate-800/80 text-slate-400 rounded-lg transition"
          title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-slate-400" />}
        </button>
      </div>

      {isActive && (
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-indigo-400 font-mono tracking-wider transition-all duration-1000">
          <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-ping" />
          <span className="capitalize">{breathingStep === 'inhale' ? 'Inhale 4s...' : breathingStep === 'hold' ? 'Hold 4s...' : 'Exhale 4s...'}</span>
        </div>
      )}
    </div>
  );
}
