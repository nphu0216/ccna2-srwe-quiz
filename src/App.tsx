import React, { useCallback } from 'react';
import {
  CHECKPOINT_DATASETS,
  CHECKPOINTS_BY_ID,
  ALL_QUESTIONS,
  QUESTIONS_BY_ID,
} from './data';
import type {
  QuizQuestion,
  QuizSessionState,
  SessionMode,
  UserSettings,
} from './types/quiz';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTheme } from './hooks/useTheme';
import { shuffleArray } from './utils/shuffle';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { QuizWorkspace } from './components/QuizWorkspace';

function getSessionKey(mode: SessionMode): string {
  if (mode.kind === 'checkpoint') return `checkpoint:${mode.checkpointId}`;
  if (mode.kind === 'all') return mode.category ? `all:${mode.category}` : 'all';
  return mode.checkpointId ? `wrong:${mode.checkpointId}` : 'wrong:all';
}

function getQuestionsForMode(mode: SessionMode, wrongIds: string[]): QuizQuestion[] {
  if (mode.kind === 'checkpoint') {
    return CHECKPOINTS_BY_ID.get(mode.checkpointId)?.questions ?? [];
  }
  if (mode.kind === 'all') {
    if (mode.category) {
      return CHECKPOINT_DATASETS.filter((cp) => cp.category === mode.category).flatMap(
        (cp) => cp.questions
      );
    }
    return ALL_QUESTIONS;
  }
  const wrongSet = new Set(wrongIds);
  if (mode.checkpointId) {
    const cp = CHECKPOINTS_BY_ID.get(mode.checkpointId);
    return (cp?.questions ?? []).filter((q) => wrongSet.has(q.id));
  }
  return ALL_QUESTIONS.filter((q) => wrongSet.has(q.id));
}

function buildFreshSession(
  mode: SessionMode,
  questions: QuizQuestion[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean
): QuizSessionState {
  const baseIds = questions.map((q) => q.id);
  const questionOrder = shuffleQuestions ? shuffleArray(baseIds) : baseIds;

  const optionOrders: Record<string, string[]> = {};
  for (const q of questions) {
    const optIds = q.options.map((o) => o.id);
    optionOrders[q.id] = shuffleOptions ? shuffleArray(optIds) : optIds;
  }

  return {
    sessionKey: getSessionKey(mode),
    mode,
    shuffleQuestions,
    shuffleOptions,
    questionOrder,
    optionOrders,
    attempts: {},
    currentIndex: 0,
    updatedAt: Date.now(),
  };
}

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  const [settings, setSettings] = useLocalStorage<UserSettings>(
    'ccna2_srwe_settings_v1',
    {
      shuffleQuestions: false,
      shuffleOptions: false,
    }
  );

  const [sessions, setSessions] = useLocalStorage<Record<string, QuizSessionState>>(
    'ccna2_srwe_sessions_v1',
    {}
  );

  const [wrongIds, setWrongIds] = useLocalStorage<string[]>(
    'ccna2_srwe_wrong_ids_v1',
    []
  );

  const [activeSessionKey, setActiveSessionKey] = useLocalStorage<string | null>(
    'ccna2_srwe_active_session_v1',
    null
  );

  const updateWrongBank = useCallback(
    (questionId: string, isCorrect: boolean, currentMode: SessionMode) => {
      setWrongIds((prev) => {
        const exists = prev.includes(questionId);
        if (!isCorrect && !exists) {
          return [...prev, questionId];
        }
        // Remove from wrong bank when user answers it correctly in wrong-review mode (or on retry)
        if (isCorrect && exists && currentMode.kind === 'wrong') {
          return prev.filter((id) => id !== questionId);
        }
        return prev;
      });
    },
    [setWrongIds]
  );

  const handleStartQuiz = useCallback(
    (mode: SessionMode, forceReset = false) => {
      const key = getSessionKey(mode);
      const existing = sessions[key];

      if (!forceReset && existing && existing.questionOrder.length > 0 && mode.kind !== 'wrong') {
        setActiveSessionKey(key);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const pool = getQuestionsForMode(mode, wrongIds);
      if (pool.length === 0) return;

      const fresh = buildFreshSession(
        mode,
        pool,
        settings.shuffleQuestions,
        settings.shuffleOptions
      );

      setSessions((prev) => ({ ...prev, [key]: fresh }));
      setActiveSessionKey(key);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [sessions, wrongIds, settings, setSessions, setActiveSessionKey]
  );

  const activeSession = activeSessionKey ? sessions[activeSessionKey] : null;

  const mutateActiveSession = useCallback(
    (updater: (sess: QuizSessionState) => QuizSessionState) => {
      if (!activeSessionKey) return;
      setSessions((prev) => {
        const curr = prev[activeSessionKey];
        if (!curr) return prev;
        return {
          ...prev,
          [activeSessionKey]: {
            ...updater(curr),
            updatedAt: Date.now(),
          },
        };
      });
    },
    [activeSessionKey, setSessions]
  );

  const handleSelectSingle = useCallback(
    (questionId: string, optionId: string) => {
      const q = QUESTIONS_BY_ID.get(questionId);
      if (!q || !activeSession) return;
      if (activeSession.attempts[questionId]?.isSubmitted) return;

      const isCorrect = q.correctOptionIds.includes(optionId);
      mutateActiveSession((sess) => ({
        ...sess,
        attempts: {
          ...sess.attempts,
          [questionId]: {
            selectedOptionIds: [optionId],
            isSubmitted: true,
            isCorrect,
          },
        },
      }));
      updateWrongBank(questionId, isCorrect, activeSession.mode);
    },
    [activeSession, mutateActiveSession, updateWrongBank]
  );

  const handleToggleMulti = useCallback(
    (questionId: string, optionId: string) => {
      if (!activeSession) return;
      const existing = activeSession.attempts[questionId];
      if (existing?.isSubmitted) return;

      const prevSelected = existing?.selectedOptionIds ?? [];
      const nextSelected = prevSelected.includes(optionId)
        ? prevSelected.filter((id) => id !== optionId)
        : [...prevSelected, optionId];

      mutateActiveSession((sess) => ({
        ...sess,
        attempts: {
          ...sess.attempts,
          [questionId]: {
            selectedOptionIds: nextSelected,
            isSubmitted: false,
            isCorrect: false,
          },
        },
      }));
    },
    [activeSession, mutateActiveSession]
  );

  const handleSubmitMulti = useCallback(
    (questionId: string) => {
      const q = QUESTIONS_BY_ID.get(questionId);
      if (!q || !activeSession) return;
      const existing = activeSession.attempts[questionId];
      if (!existing || existing.isSubmitted || existing.selectedOptionIds.length === 0) return;

      const selectedSet = new Set(existing.selectedOptionIds);
      const isCorrect =
        selectedSet.size === q.correctOptionIds.length &&
        q.correctOptionIds.every((id) => selectedSet.has(id));

      mutateActiveSession((sess) => ({
        ...sess,
        attempts: {
          ...sess.attempts,
          [questionId]: {
            ...existing,
            isSubmitted: true,
            isCorrect,
          },
        },
      }));
      updateWrongBank(questionId, isCorrect, activeSession.mode);
    },
    [activeSession, mutateActiveSession, updateWrongBank]
  );

  const handleRevealMatching = useCallback(
    (questionId: string) => {
      mutateActiveSession((sess) => ({
        ...sess,
        attempts: {
          ...sess.attempts,
          [questionId]: {
            selectedOptionIds: [],
            isSubmitted: false,
            isCorrect: false,
            isRevealed: true,
          },
        },
      }));
    },
    [mutateActiveSession]
  );

  const handleGradeMatching = useCallback(
    (questionId: string, isCorrect: boolean) => {
      if (!activeSession) return;
      mutateActiveSession((sess) => ({
        ...sess,
        attempts: {
          ...sess.attempts,
          [questionId]: {
            selectedOptionIds: [],
            isSubmitted: true,
            isCorrect,
            isRevealed: true,
          },
        },
      }));
      updateWrongBank(questionId, isCorrect, activeSession.mode);
    },
    [activeSession, mutateActiveSession, updateWrongBank]
  );

  const handleToggleSessionShuffleQuestions = useCallback(() => {
    if (!activeSession) return;
    const nextShuffle = !activeSession.shuffleQuestions;
    setSettings((s) => ({ ...s, shuffleQuestions: nextShuffle }));

    mutateActiveSession((sess) => {
      const currentQId = sess.questionOrder[sess.currentIndex];
      let baseOrder: string[];
      if (nextShuffle) {
        baseOrder = shuffleArray(sess.questionOrder);
      } else {
        // Restore canonical order
        const setIds = new Set(sess.questionOrder);
        baseOrder = ALL_QUESTIONS.filter((q) => setIds.has(q.id)).map((q) => q.id);
      }
      const newIdx = Math.max(0, baseOrder.indexOf(currentQId));
      return {
        ...sess,
        shuffleQuestions: nextShuffle,
        questionOrder: baseOrder,
        currentIndex: newIdx,
      };
    });
  }, [activeSession, mutateActiveSession, setSettings]);

  const handleToggleSessionShuffleOptions = useCallback(() => {
    if (!activeSession) return;
    const nextShuffleOpt = !activeSession.shuffleOptions;
    setSettings((s) => ({ ...s, shuffleOptions: nextShuffleOpt }));

    mutateActiveSession((sess) => {
      const updatedOrders = { ...sess.optionOrders };
      for (const qId of sess.questionOrder) {
        // Do not reorder options on already-submitted questions
        if (sess.attempts[qId]?.isSubmitted) continue;
        const q = QUESTIONS_BY_ID.get(qId);
        if (!q) continue;
        const canonical = q.options.map((o) => o.id);
        updatedOrders[qId] = nextShuffleOpt ? shuffleArray(canonical) : canonical;
      }
      return {
        ...sess,
        shuffleOptions: nextShuffleOpt,
        optionOrders: updatedOrders,
      };
    });
  }, [activeSession, mutateActiveSession, setSettings]);

  const handleResetCurrentSession = useCallback(() => {
    if (!activeSession) return;
    const pool = activeSession.questionOrder
      .map((id) => QUESTIONS_BY_ID.get(id))
      .filter((q): q is QuizQuestion => Boolean(q));

    // Restore canonical pool order before applying shuffle setting
    const poolSet = new Set(pool.map((q) => q.id));
    const canonicalPool = ALL_QUESTIONS.filter((q) => poolSet.has(q.id));

    const fresh = buildFreshSession(
      activeSession.mode,
      canonicalPool,
      activeSession.shuffleQuestions,
      activeSession.shuffleOptions
    );
    setSessions((prev) => ({ ...prev, [activeSession.sessionKey]: fresh }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSession, setSessions]);

  const handleRetrySessionWrong = useCallback(() => {
    if (!activeSession) return;
    const sessionWrongQuestions = activeSession.questionOrder
      .filter((qId) => {
        const att = activeSession.attempts[qId];
        return att?.isSubmitted && !att.isCorrect;
      })
      .map((qId) => QUESTIONS_BY_ID.get(qId))
      .filter((q): q is QuizQuestion => Boolean(q));

    if (sessionWrongQuestions.length === 0) return;

    const retryMode: SessionMode = {
      kind: 'wrong',
      checkpointId:
        activeSession.mode.kind === 'checkpoint'
          ? activeSession.mode.checkpointId
          : activeSession.mode.kind === 'wrong'
          ? activeSession.mode.checkpointId
          : undefined,
      title: 'Làm lại các câu sai vừa làm',
    };
    const key = `wrong:session-retry`;
    const fresh: QuizSessionState = {
      ...buildFreshSession(
        retryMode,
        sessionWrongQuestions,
        settings.shuffleQuestions,
        settings.shuffleOptions
      ),
      sessionKey: key,
    };

    setSessions((prev) => ({ ...prev, [key]: fresh }));
    setActiveSessionKey(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSession, settings, setSessions, setActiveSessionKey]);

  // Resolve header titles for active session
  let sessionTitle = '';
  let sessionSubtitle = '';
  if (activeSession) {
    const m = activeSession.mode;
    if (m.kind === 'checkpoint') {
      const cp = CHECKPOINTS_BY_ID.get(m.checkpointId);
      const prefix =
        cp?.category === 'final'
          ? 'Final Exam'
          : cp?.category === 'module'
          ? 'Module Quiz'
          : `Checkpoint ${cp?.order ?? ''}`;
      sessionSubtitle = cp ? `${prefix} • ${cp.moduleRange}` : 'Exam';
      sessionTitle = cp ? cp.title : m.checkpointId;
    } else if (m.kind === 'all') {
      if (m.category === 'checkpoint') {
        sessionSubtitle = 'Chế độ Tổng hợp • 5 Checkpoint Exams';
        sessionTitle = 'Trộn tất cả 5 bài Checkpoint Exam (Modules 1 – 16)';
      } else if (m.category === 'final') {
        sessionSubtitle = 'Chế độ Tổng hợp • Final Exams';
        sessionTitle = 'Trộn Practice Final & Course FINAL Exam';
      } else if (m.category === 'module') {
        sessionSubtitle = 'Chế độ Tổng hợp • 17 Module Quizzes';
        sessionTitle = 'Trộn tất cả 17 bài Module Quiz (Modules 1 – 17)';
      } else {
        sessionSubtitle = 'Chế độ Tổng hợp Toàn khóa • 24 bộ đề';
        sessionTitle = 'Trộn tất cả 24 bộ đề CCNA 2 v7 (SRWE)';
      }
    } else {
      sessionSubtitle = 'Chế độ Ôn tập Khắc phục Lỗi sai';
      sessionTitle = m.title || 'Làm lại các câu sai';
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        isInQuiz={Boolean(activeSession)}
        onGoHome={() => setActiveSessionKey(null)}
        wrongTotalCount={wrongIds.length}
        onStartGlobalWrongQuiz={() =>
          handleStartQuiz({ kind: 'wrong', title: 'Làm lại tất cả câu sai' }, true)
        }
      />

      <div className="flex-1">
        {!activeSession ? (
          <HomeDashboard
            checkpoints={CHECKPOINT_DATASETS}
            sessions={sessions}
            wrongIds={wrongIds}
            settings={settings}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onStartQuiz={handleStartQuiz}
            onClearWrongBank={() => setWrongIds([])}
          />
        ) : (
          <QuizWorkspace
            sessionTitle={sessionTitle}
            sessionSubtitle={sessionSubtitle}
            session={activeSession}
            questionsById={QUESTIONS_BY_ID}
            checkpointsById={CHECKPOINTS_BY_ID}
            onSelectIndex={(idx) =>
              mutateActiveSession((sess) => ({ ...sess, currentIndex: idx }))
            }
            onSelectSingle={handleSelectSingle}
            onToggleMulti={handleToggleMulti}
            onSubmitMulti={handleSubmitMulti}
            onRevealMatching={handleRevealMatching}
            onGradeMatching={handleGradeMatching}
            onToggleShuffleQuestions={handleToggleSessionShuffleQuestions}
            onToggleShuffleOptions={handleToggleSessionShuffleOptions}
            onResetSession={handleResetCurrentSession}
            onRetrySessionWrong={handleRetrySessionWrong}
            onGoHome={() => setActiveSessionKey(null)}
          />
        )}
      </div>

      <footer className="mt-10 border-t border-slate-200/80 dark:border-slate-800/80 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
        CCNA 2 v7.0 (SRWE) Checkpoint Exam Practice • Dữ liệu câu hỏi tiếng Anh gốc phục vụ ôn tập cá nhân
      </footer>
    </div>
  );
};

export default App;
