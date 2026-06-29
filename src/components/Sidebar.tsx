/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LayoutDashboard, Zap, Calendar, PlaySquare, LogOut, User, X } from 'lucide-react';
import { UserProfile } from '../types';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  user: UserProfile | null;
  onLogout: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({ 
  currentPage, 
  onNavigate, 
  user, 
  onLogout,
  isMobileOpen = false,
  onCloseMobile
}: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'active', label: 'Action Planner', icon: PlaySquare },
    { id: 'rescue', label: 'Rescue Plan', icon: Zap },
    { id: 'calendar', label: 'Milestone Timeline', icon: Calendar },
  ];

  const handleNavigation = (page: string) => {
    onNavigate(page);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Sidebar Backdrop Overlay */}
      {isMobileOpen && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-40 md:hidden transition-opacity cursor-pointer"
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 w-64 bg-slate-950 border-r border-slate-900 p-6 flex flex-col justify-between h-full z-50 shrink-0
        transition-transform duration-300 ease-in-out md:translate-x-0 md:sticky md:z-10
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="space-y-8">
          {/* Brand logo / Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-gradient-to-tr from-rose-500 to-indigo-500 rounded-xl flex items-center justify-center border border-rose-500/20 text-white font-bold text-lg shadow-lg shadow-rose-500/10">
                Ω
              </div>
              <div>
                <h1 className="font-display font-bold text-sm tracking-wide text-slate-100 uppercase">Life Saver</h1>
                <span className="text-[10px] text-indigo-400 font-mono tracking-wider uppercase font-semibold">Task Planner</span>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={onCloseMobile}
              className="md:hidden p-2 hover:bg-slate-900 text-slate-400 hover:text-slate-200 rounded-lg transition cursor-pointer"
              aria-label="Close Navigation Menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-500/10 to-indigo-500/5 border-l-2 border-indigo-500 text-indigo-200 font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile footer */}
        {user && (
          <div className="border-t border-slate-900 pt-5 space-y-4">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover border border-slate-800" />
              ) : (
                <div className="h-9 w-9 rounded-full bg-slate-900 flex items-center justify-center text-slate-400 border border-slate-800">
                  <User className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-slate-200 truncate">{user.displayName}</h3>
                <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 rounded-lg transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout Account
            </button>
          </div>
        )}
      </div>
    </>
  );
}
