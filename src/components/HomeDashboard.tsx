import React, { useState } from 'react';
import {
  BookOpen,
  Shuffle,
  Layers,
  RotateCcw,
  Play,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Trash2,
  Sparkles,
  Award,
  ListChecks,
} from 'lucide-react';
import type {
  CheckpointDataset,
  ExamCategory,
  QuizSessionState,
  SessionMode,
  UserSettings,
} from '../types/quiz';

interface HomeDashboardProps {
  checkpoints: CheckpointDataset[];
  sessions: Record<string, QuizSessionState>;
  wrongIds: string[];
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onStartQuiz: (mode: SessionMode, forceReset?: boolean) => void;
  onClearWrongBank: () => void;
}

type CategoryTab = 'all' | ExamCategory;

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  checkpoints,
  sessions,
  wrongIds,
  settings,
  onUpdateSettings,
  onStartQuiz,
  onClearWrongBank,
}) => {
  const [confirmClearWrong, setConfirmClearWrong] = useState(false);
  const [activeTab, setActiveTab] = useState<CategoryTab>('all');

  const checkpointGroup = checkpoints.filter((c) => c.category === 'checkpoint');
  const finalGroup = checkpoints.filter((c) => c.category === 'final');
  const moduleGroup = checkpoints.filter((c) => c.category === 'module');

  const totalQuestionsAll = checkpoints.reduce((acc, cp) => acc + cp.questionCount, 0);
  const totalCheckpointQuestions = checkpointGroup.reduce((acc, cp) => acc + cp.questionCount, 0);
  const wrongSet = new Set(wrongIds);

  let totalAnsweredExams = 0;
  let totalCorrectExams = 0;

  checkpoints.forEach((cp) => {
    const sess = sessions[`checkpoint:${cp.id}`];
    if (sess) {
      Object.values(sess.attempts).forEach((att) => {
        if (att.isSubmitted) {
          totalAnsweredExams++;
          if (att.isCorrect) totalCorrectExams++;
        }
      });
    }
  });

  const allCpSession = sessions['all:checkpoint'];
  const allCpAnswered = allCpSession
    ? Object.values(allCpSession.attempts).filter((a) => a.isSubmitted).length
    : 0;

  const allEverythingSession = sessions['all'];
  const allEverythingAnswered = allEverythingSession
    ? Object.values(allEverythingSession.attempts).filter((a) => a.isSubmitted).length
    : 0;

  const renderExamCard = (cp: CheckpointDataset) => {
    const sess = sessions[`checkpoint:${cp.id}`];
    const attemptsList = sess ? Object.values(sess.attempts) : [];
    const answered = attemptsList.filter((a) => a.isSubmitted).length;
    const correct = attemptsList.filter((a) => a.isSubmitted && a.isCorrect).length;
    const wrongInSession = answered - correct;
    const cpWrongBankCount = cp.questions.filter((q) => wrongSet.has(q.id)).length;
    const pct = cp.questionCount > 0 ? Math.round((answered / cp.questionCount) * 100) : 0;

    const multiCount = cp.questions.filter((q) => q.type === 'multiple').length;
    const imgCount = cp.questions.filter((q) => q.images.length > 0).length;

    const badgeStyle =
      cp.category === 'final'
        ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
        : cp.category === 'module'
        ? 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300'
        : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300';

    const badgeText =
      cp.category === 'checkpoint'
        ? `Checkpoint ${cp.order} • ${cp.moduleRange}`
        : cp.category === 'final'
        ? `Final Exam • ${cp.moduleRange}`
        : cp.moduleRange;

    const barColor =
      cp.category === 'final'
        ? 'bg-amber-500'
        : cp.category === 'module'
        ? 'bg-teal-600'
        : 'bg-blue-600';

    const btnColor =
      cp.category === 'final'
        ? 'bg-amber-600 hover:bg-amber-500'
        : cp.category === 'module'
        ? 'bg-teal-600 hover:bg-teal-500'
        : 'bg-blue-600 hover:bg-blue-500';

    return (
      <div
        key={cp.id}
        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md"
      >
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${badgeStyle}`}>
              {badgeText}
            </span>
            <a
              href={cp.sourceUrl}
              target="_blank"
              rel="noreferrer"
              title="Xem trang nguồn ITExamAnswers"
              className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
            {cp.title}
          </h3>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">
              {cp.questionCount} câu hỏi
            </span>
            {multiCount > 0 && (
              <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">
                {multiCount} chọn nhiều
              </span>
            )}
            {imgCount > 0 && (
              <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">
                {imgCount} có sơ đồ
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="mb-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                Đã làm: <strong>{answered}</strong>/{cp.questionCount} ({pct}%)
              </span>
              {answered > 0 && (
                <span className="flex items-center gap-2 font-semibold">
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {correct}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                    <XCircle className="h-3.5 w-3.5" />
                    {wrongInSession}
                  </span>
                </span>
              )}
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onStartQuiz({ kind: 'checkpoint', checkpointId: cp.id }, false)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition sm:text-sm ${btnColor}`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {answered > 0 && answered < cp.questionCount
                  ? 'Tiếp tục'
                  : answered === cp.questionCount
                  ? 'Xem lại bài'
                  : 'Luyện tập'}
              </span>
            </button>

            {answered > 0 && (
              <button
                type="button"
                onClick={() => onStartQuiz({ kind: 'checkpoint', checkpointId: cp.id }, true)}
                title="Reset và làm lại từ đầu"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}

            {cpWrongBankCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  onStartQuiz(
                    {
                      kind: 'wrong',
                      checkpointId: cp.id,
                      title: `Câu sai — ${cp.moduleRange}`,
                    },
                    true
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-rose-100 dark:bg-rose-950/70 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-200 dark:hover:bg-rose-900/60"
              >
                <span>Câu sai ({cpWrongBankCount})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero & Settings Banner */}
      <section className="mb-8 overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 dark:bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Cisco Networking Academy • CCNAv7 SRWE Full Suite</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Hệ thống Ôn thi Trọn bộ CCNA 2 v7 (SRWE)
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Đầy đủ <strong>{checkpoints.length} bộ đề</strong> gồm{' '}
              <strong>{checkpointGroup.length} Checkpoint Exam</strong>,{' '}
              <strong>{finalGroup.length} bài Final Exam</strong> và{' '}
              <strong>{moduleGroup.length} Module Quiz (1–17)</strong> — tổng cộng{' '}
              <strong>{totalQuestionsAll} câu hỏi</strong> gốc tiếng Anh kèm giải thích & sơ đồ mạng.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[340px]">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-800/80 p-3.5 text-center shadow-sm">
              <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400">
                {totalQuestionsAll}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Tổng câu hỏi
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-800/80 p-3.5 text-center shadow-sm">
              <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {totalAnsweredExams > 0
                  ? `${Math.round((totalCorrectExams / totalAnsweredExams) * 100)}%`
                  : '—'}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Tỷ lệ đúng
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-800/80 p-3.5 text-center shadow-sm">
              <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400">
                {wrongIds.length}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Câu đang sai
              </div>
            </div>
          </div>
        </div>

        {/* Shuffle Toggles */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200/70 dark:border-slate-800 pt-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tuỳ chọn khi bắt đầu bài mới:
          </span>

          <button
            type="button"
            onClick={() => onUpdateSettings({ shuffleQuestions: !settings.shuffleQuestions })}
            aria-pressed={settings.shuffleQuestions}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              settings.shuffleQuestions
                ? 'border-blue-500 bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Shuffle className="h-4 w-4" />
            <span>Xáo trộn câu hỏi: {settings.shuffleQuestions ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ shuffleOptions: !settings.shuffleOptions })}
            aria-pressed={settings.shuffleOptions}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              settings.shuffleOptions
                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Shuffle className="h-4 w-4" />
            <span>Xáo trộn thứ tự đáp án: {settings.shuffleOptions ? 'Bật' : 'Tắt'}</span>
          </button>
        </div>
      </section>

      {/* Special Practice Modes: Mix & Wrong Retry */}
      <section className="mb-8 grid gap-4 md:grid-cols-2">
        {/* Mix All Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Layers className="h-3.5 w-3.5" />
                <span>Luyện thi Tổng hợp</span>
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {totalQuestionsAll} câu hỏi
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Trộn nhiều bộ đề cùng lúc
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Chọn trộn nhanh 5 bài Checkpoint Exam hoặc trộn toàn bộ 24 bộ đề (Checkpoint + Final + Module Quiz).
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onStartQuiz({ kind: 'all', category: 'checkpoint' }, false)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 sm:text-sm"
            >
              <Play className="h-4 w-4" />
              <span>
                {allCpAnswered > 0
                  ? `Tiếp tục 5 Checkpoint (${allCpAnswered}/${totalCheckpointQuestions})`
                  : `Trộn 5 Checkpoint (${totalCheckpointQuestions} câu)`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onStartQuiz({ kind: 'all' }, false)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:text-sm"
            >
              <Layers className="h-4 w-4" />
              <span>
                {allEverythingAnswered > 0
                  ? `Tiếp tục tất cả (${allEverythingAnswered}/${totalQuestionsAll})`
                  : `Trộn tất cả 24 bài`}
              </span>
            </button>
          </div>
        </div>

        {/* Wrong Questions Review Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-rose-200/80 dark:border-rose-900/60 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Khắc phục lỗi sai</span>
              </span>
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {wrongIds.length} câu cần ôn
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Làm lại các câu sai
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Tự động lưu lại mọi câu bạn trả lời sai trên tất cả 24 bộ đề. Làm đúng lại sẽ tự động xoá khỏi danh sách câu sai.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              disabled={wrongIds.length === 0}
              onClick={() =>
                onStartQuiz({ kind: 'wrong', title: 'Làm lại tất cả câu sai' }, true)
              }
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              <Play className="h-4 w-4" />
              <span>
                {wrongIds.length > 0
                  ? `Ôn ngay ${wrongIds.length} câu sai`
                  : 'Chưa có câu sai nào'}
              </span>
            </button>

            {wrongIds.length > 0 && !confirmClearWrong && (
              <button
                type="button"
                onClick={() => setConfirmClearWrong(true)}
                title="Xoá danh sách câu sai"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xoá DS</span>
              </button>
            )}

            {confirmClearWrong && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearWrongBank();
                    setConfirmClearWrong(false);
                  }}
                  className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Xác nhận xoá
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearWrong(false)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Huỷ
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Category Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'all'
              ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Tất cả ({checkpoints.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('checkpoint')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'checkpoint'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Checkpoint Exams ({checkpointGroup.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('final')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'final'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Final Exams ({finalGroup.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('module')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            activeTab === 'module'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Module Quizzes 1–17 ({moduleGroup.length})
        </button>
      </div>

      {/* Section 1: Checkpoint Exams */}
      {(activeTab === 'all' || activeTab === 'checkpoint') && (
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span>Checkpoint Exams — Nhóm Module ({checkpointGroup.length} bài)</span>
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {checkpointGroup.map(renderExamCard)}
          </div>
        </section>
      )}

      {/* Section 2: Final Exams */}
      {(activeTab === 'all' || activeTab === 'final') && (
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              <Award className="h-5 w-5 text-amber-500" />
              <span>Practice Final & Course FINAL Exam ({finalGroup.length} bài)</span>
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {finalGroup.map(renderExamCard)}
          </div>
        </section>
      )}

      {/* Section 3: Module Quizzes 1-17 */}
      {(activeTab === 'all' || activeTab === 'module') && (
        <section className="mb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              <ListChecks className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <span>Module Quizzes Lẻ — Modules 1 đến 17 ({moduleGroup.length} bài)</span>
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {moduleGroup.map(renderExamCard)}
          </div>
        </section>
      )}
    </main>
  );
};
