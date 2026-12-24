import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, RefreshCw } from 'lucide-react';
import type { QuestionAttempt } from '../types/quiz';

interface QuestionNavigatorProps {
  questionOrder: string[];
  attempts: Record<string, QuestionAttempt>;
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  onResetSession: () => void;
  onRetrySessionWrong: () => void;
}

type FilterTab = 'all' | 'unanswered' | 'wrong';

export const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  questionOrder,
  attempts,
  currentIndex,
  onSelectIndex,
  onResetSession,
  onRetrySessionWrong,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  let correctCount = 0;
  let wrongCount = 0;

  questionOrder.forEach((qId) => {
    const att = attempts[qId];
    if (att?.isSubmitted) {
      if (att.isCorrect) correctCount++;
      else wrongCount++;
    }
  });

  const total = questionOrder.length;
  const unansweredCount = total - correctCount - wrongCount;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Bảng câu hỏi
        </h3>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {correctCount + wrongCount} / {total} đã làm
        </span>
      </div>

      {/* Color Legend */}
      <div className="mb-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2 text-center text-[11px] font-semibold">
        <div className="flex items-center justify-center gap-1.5 text-emerald-700 dark:text-emerald-400">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span>Đúng: {correctCount}</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-rose-700 dark:text-rose-400">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          <span>Sai: {wrongCount}</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span>Chưa: {unansweredCount}</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-3 flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`flex-1 rounded-lg py-1.5 transition ${
            filter === 'all'
              ? 'bg-white dark:bg-slate-700 font-semibold text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Tất cả ({total})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unanswered')}
          className={`flex-1 rounded-lg py-1.5 transition ${
            filter === 'unanswered'
              ? 'bg-white dark:bg-slate-700 font-semibold text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Chưa làm ({unansweredCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter('wrong')}
          className={`flex-1 rounded-lg py-1.5 transition ${
            filter === 'wrong'
              ? 'bg-white dark:bg-slate-700 font-semibold text-rose-600 dark:text-rose-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Câu sai ({wrongCount})
        </button>
      </div>

      {/* Number Grid */}
      <div className="max-h-[340px] overflow-y-auto pr-1 py-1">
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
          {questionOrder.map((qId, idx) => {
            const att = attempts[qId];
            const isSubmitted = att?.isSubmitted ?? false;
            const isCorrect = att?.isCorrect ?? false;
            const isActive = idx === currentIndex;

            if (filter === 'unanswered' && isSubmitted) return null;
            if (filter === 'wrong' && (!isSubmitted || isCorrect)) return null;

            let btnStyle =
              'border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';

            if (isSubmitted && isCorrect) {
              btnStyle =
                'border-emerald-600 bg-emerald-500 text-white hover:bg-emerald-600';
            } else if (isSubmitted && !isCorrect) {
              btnStyle =
                'border-rose-600 bg-rose-500 text-white hover:bg-rose-600';
            }

            return (
              <button
                key={qId}
                type="button"
                onClick={() => onSelectIndex(idx)}
                className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition ${btnStyle} ${
                  isActive
                    ? 'ring-2 ring-blue-600 dark:ring-blue-400 ring-offset-2 dark:ring-offset-slate-900 font-extrabold'
                    : ''
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {filter === 'wrong' && wrongCount === 0 && (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Chưa có câu trả lời sai nào trong bài này.
          </p>
        )}
        {filter === 'unanswered' && unansweredCount === 0 && (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Bạn đã hoàn thành toàn bộ câu hỏi!
          </p>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="mt-4 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3.5">
        {wrongCount > 0 && (
          <button
            type="button"
            onClick={onRetrySessionWrong}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Làm lại các câu sai ({wrongCount} câu)</span>
          </button>
        )}

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset tiến độ</span>
          </button>
        ) : (
          <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 p-2.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Xoá tiến độ của bài luyện tập này?</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-lg bg-rose-600 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Xác nhận Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                Huỷ
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
