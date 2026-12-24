import React from 'react';
import { Network, Sun, Moon, Home, RotateCcw } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  isInQuiz: boolean;
  onGoHome: () => void;
  wrongTotalCount: number;
  onStartGlobalWrongQuiz: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  isInQuiz,
  onGoHome,
  wrongTotalCount,
  onStartGlobalWrongQuiz,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20 transition group-hover:scale-105">
            <Network className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                CCNA 2 v7 (SRWE)
              </span>
              <span className="hidden rounded-md bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 sm:inline-block">
                Checkpoint Quiz
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 md:block">
              Switching, Routing, and Wireless Essentials
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {isInQuiz && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-200 dark:hover:bg-slate-700 sm:text-sm"
            >
              <Home className="h-4 w-4" />
              <span>Trang chủ</span>
            </button>
          )}

          {!isInQuiz && wrongTotalCount > 0 && (
            <button
              type="button"
              onClick={onStartGlobalWrongQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-500 sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ôn câu sai ({wrongTotalCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            title={theme === 'dark' ? 'Chế độ Sáng (Light Mode)' : 'Chế độ Tối (Dark Mode)'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm transition hover:bg-slate-100 dark:hover:bg-slate-700 sm:text-sm"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">Sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                <span className="hidden sm:inline">Tối</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
