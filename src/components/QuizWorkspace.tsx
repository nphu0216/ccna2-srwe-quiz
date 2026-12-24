import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Trophy,
  RefreshCw,
  Home,
  LayoutGrid,
  X,
} from 'lucide-react';
import type {
  CheckpointDataset,
  QuizImage,
  QuizOption,
  QuizQuestion,
  QuizSessionState,
} from '../types/quiz';
import { QuestionCard } from './QuestionCard';
import { QuestionNavigator } from './QuestionNavigator';
import { ImageLightbox } from './ImageLightbox';

interface QuizWorkspaceProps {
  sessionTitle: string;
  sessionSubtitle: string;
  session: QuizSessionState;
  questionsById: Map<string, QuizQuestion>;
  checkpointsById: Map<string, CheckpointDataset>;
  onSelectIndex: (index: number) => void;
  onSelectSingle: (questionId: string, optionId: string) => void;
  onToggleMulti: (questionId: string, optionId: string) => void;
  onSubmitMulti: (questionId: string) => void;
  onRevealMatching: (questionId: string) => void;
  onGradeMatching: (questionId: string, isCorrect: boolean) => void;
  onToggleShuffleQuestions: () => void;
  onToggleShuffleOptions: () => void;
  onResetSession: () => void;
  onRetrySessionWrong: () => void;
  onGoHome: () => void;
}

export const QuizWorkspace: React.FC<QuizWorkspaceProps> = ({
  sessionTitle,
  sessionSubtitle,
  session,
  questionsById,
  checkpointsById,
  onSelectIndex,
  onSelectSingle,
  onToggleMulti,
  onSubmitMulti,
  onRevealMatching,
  onGradeMatching,
  onToggleShuffleQuestions,
  onToggleShuffleOptions,
  onResetSession,
  onRetrySessionWrong,
  onGoHome,
}) => {
  const [lightboxState, setLightboxState] = useState<{
    image: QuizImage | null;
    src: string;
  }>({ image: null, src: '' });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const total = session.questionOrder.length;
  const safeIndex = Math.min(Math.max(0, session.currentIndex), Math.max(0, total - 1));
  const currentQuestionId = session.questionOrder[safeIndex];
  const currentQuestion = currentQuestionId ? questionsById.get(currentQuestionId) : undefined;

  // Stats calculation
  let answeredCount = 0;
  let correctCount = 0;
  session.questionOrder.forEach((qId) => {
    const att = session.attempts[qId];
    if (att?.isSubmitted) {
      answeredCount++;
      if (att.isCorrect) correctCount++;
    }
  });
  const wrongCount = answeredCount - correctCount;
  const progressPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
  const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const isAllFinished = total > 0 && answeredCount === total;

  // Keyboard navigation (Left / Right arrows)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (lightboxState.image) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft' && safeIndex > 0) {
        onSelectIndex(safeIndex - 1);
      } else if (e.key === 'ArrowRight' && safeIndex < total - 1) {
        onSelectIndex(safeIndex + 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxState.image, safeIndex, total, onSelectIndex]);

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-slate-700 dark:text-slate-300">
          Không có câu hỏi nào trong chế độ này.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <Home className="h-4 w-4" />
          <span>Quay về Trang chủ</span>
        </button>
      </div>
    );
  }

  // Resolve ordered options for current question
  const optionOrderIds = session.optionOrders[currentQuestion.id];
  const orderedOptions: QuizOption[] = optionOrderIds
    ? optionOrderIds
        .map((optId) => currentQuestion.options.find((o) => o.id === optId))
        .filter((o): o is QuizOption => Boolean(o))
    : currentQuestion.options;

  const cpDataset = checkpointsById.get(currentQuestion.checkpointId);
  const checkpointLabel = cpDataset ? cpDataset.moduleRange : currentQuestion.checkpointId;

  return (
    <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
      {/* Top Session Progress & Controls Card */}
      <section className="mb-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              {sessionSubtitle}
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              {sessionTitle}
            </h1>
          </div>

          {/* Live Score & Shuffle Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
              Điểm:{' '}
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {correctCount}
              </span>{' '}
              / {total}
              {answeredCount > 0 && (
                <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                  ({accuracyPct}% đúng)
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleShuffleQuestions}
              aria-pressed={session.shuffleQuestions}
              title="Bật/Tắt xáo trộn thứ tự câu hỏi"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                session.shuffleQuestions
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Trộn câu: {session.shuffleQuestions ? 'Bật' : 'Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleShuffleOptions}
              aria-pressed={session.shuffleOptions}
              title="Bật/Tắt xáo trộn thứ tự đáp án (áp dụng cho các câu chưa trả lời)"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                session.shuffleOptions
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Trộn đáp án: {session.shuffleOptions ? 'Bật' : 'Tắt'}</span>
            </button>
          </div>
        </div>

        {/* Multi-segment Progress Bar */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>
              Tiến độ hoàn thành: {answeredCount} / {total} câu ({progressPct}%)
            </span>
            <span>
              Đúng {correctCount} • Sai {wrongCount}
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {total > 0 && correctCount > 0 && (
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(correctCount / total) * 100}%` }}
              />
            )}
            {total > 0 && wrongCount > 0 && (
              <div
                className="h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${(wrongCount / total) * 100}%` }}
              />
            )}
          </div>
        </div>
      </section>

      {/* Completion Banner when all questions are answered */}
      {isAllFinished && (
        <section className="mb-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-blue-50/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-blue-950/30 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                  Hoàn thành bài luyện tập! Kết quả: {correctCount}/{total} ({accuracyPct}%)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                  {wrongCount > 0
                    ? `Bạn còn ${wrongCount} câu trả lời chưa chính xác. Hãy làm lại các câu sai để nắm chắc kiến thức!`
                    : 'Xuất sắc! Bạn đã trả lời đúng 100% tất cả các câu hỏi trong bài này.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {wrongCount > 0 && (
                <button
                  type="button"
                  onClick={onRetrySessionWrong}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-500 sm:text-sm"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Làm lại {wrongCount} câu sai</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 sm:text-sm"
              >
                <span>Làm lại từ đầu</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main 2-Column Content */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left: Question Card & Bottom Navigation */}
        <div className="space-y-4">
          <QuestionCard
            question={currentQuestion}
            orderedOptions={orderedOptions}
            checkpointLabel={checkpointLabel}
            questionIndex={safeIndex}
            totalQuestions={total}
            attempt={session.attempts[currentQuestion.id]}
            onSelectSingle={(optId) => onSelectSingle(currentQuestion.id, optId)}
            onToggleMulti={(optId) => onToggleMulti(currentQuestion.id, optId)}
            onSubmitMulti={() => onSubmitMulti(currentQuestion.id)}
            onRevealMatching={() => onRevealMatching(currentQuestion.id)}
            onGradeMatching={(isCorrect) => onGradeMatching(currentQuestion.id, isCorrect)}
            onOpenLightbox={(img, src) => setLightboxState({ image: img, src })}
          />

          {/* Prev / Next Navigation Bar */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => onSelectIndex(safeIndex - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-100 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Câu trước</span>
            </button>

            {/* Mobile Navigator Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 lg:hidden"
            >
              <LayoutGrid className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>
                Bảng câu ({safeIndex + 1}/{total})
              </span>
            </button>

            <span className="hidden text-xs font-medium text-slate-400 dark:text-slate-500 lg:inline">
              Mẹo: Dùng phím mũi tên ← / → để chuyển câu nhanh
            </span>

            <button
              type="button"
              disabled={safeIndex >= total - 1}
              onClick={() => onSelectIndex(safeIndex + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              <span>Câu tiếp</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Sticky Question Navigator on Desktop */}
        <aside className="hidden lg:sticky lg:top-20 lg:block">
          <QuestionNavigator
            questionOrder={session.questionOrder}
            attempts={session.attempts}
            currentIndex={safeIndex}
            onSelectIndex={onSelectIndex}
            onResetSession={onResetSession}
            onRetrySessionWrong={onRetrySessionWrong}
          />
        </aside>
      </div>

      {/* Mobile Question Navigator Modal/Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Điều hướng câu hỏi
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-2">
              <QuestionNavigator
                questionOrder={session.questionOrder}
                attempts={session.attempts}
                currentIndex={safeIndex}
                onSelectIndex={(idx) => {
                  onSelectIndex(idx);
                  setMobileNavOpen(false);
                }}
                onResetSession={() => {
                  onResetSession();
                  setMobileNavOpen(false);
                }}
                onRetrySessionWrong={() => {
                  onRetrySessionWrong();
                  setMobileNavOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      <ImageLightbox
        image={lightboxState.image}
        resolvedSrc={lightboxState.src}
        onClose={() => setLightboxState({ image: null, src: '' })}
      />
    </main>
  );
};
