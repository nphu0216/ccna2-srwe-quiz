import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  Check,
  Terminal,
  HelpCircle,
} from 'lucide-react';
import type {
  QuizQuestion,
  QuizOption,
  QuestionAttempt,
  QuizImage,
} from '../types/quiz';
import { SmartImage } from './SmartImage';
import { ExplanationBox } from './ExplanationBox';

interface QuestionCardProps {
  question: QuizQuestion;
  orderedOptions: QuizOption[];
  checkpointLabel: string;
  questionIndex: number;
  totalQuestions: number;
  attempt?: QuestionAttempt;
  onSelectSingle: (optionId: string) => void;
  onToggleMulti: (optionId: string) => void;
  onSubmitMulti: () => void;
  onRevealMatching: () => void;
  onGradeMatching: (isCorrect: boolean) => void;
  onOpenLightbox: (image: QuizImage, resolvedSrc: string) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  orderedOptions,
  checkpointLabel,
  questionIndex,
  totalQuestions,
  attempt,
  onSelectSingle,
  onToggleMulti,
  onSubmitMulti,
  onRevealMatching,
  onGradeMatching,
  onOpenLightbox,
}) => {
  const selectedIds = attempt?.selectedOptionIds ?? [];
  const isSubmitted = attempt?.isSubmitted ?? false;
  const isRevealed = attempt?.isRevealed ?? false;
  const correctSet = new Set(question.correctOptionIds);

  const renderTypeBadge = () => {
    if (question.type === 'multiple') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-900/50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          Chọn nhiều đáp án ({question.requiredSelections})
        </span>
      );
    }
    if (question.type === 'matching') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
          Ghép nối / Tự đối chiếu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 dark:bg-sky-900/50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
        Chọn 1 đáp án
      </span>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm sm:p-7">
      {/* Top Meta Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-900 dark:bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
            Câu {questionIndex + 1} / {totalQuestions}
          </span>
          <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            {checkpointLabel} • #{question.originalNumber}
          </span>
          {renderTypeBadge()}
        </div>

        {isSubmitted && (
          <div>
            {attempt?.isCorrect ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Chính xác</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-700 px-3 py-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                <XCircle className="h-3.5 w-3.5" />
                <span>Chưa chính xác</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Question Prompt (Original English) */}
      <div className="space-y-4">
        <h2 className="whitespace-pre-line text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-lg">
          {question.prompt}
        </h2>

        {/* Prompt CLI Code Blocks */}
        {question.promptCodeBlocks &&
          question.promptCodeBlocks.map((code, idx) => (
            <div key={idx} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
              <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                <span>CLI Output / Configuration</span>
              </div>
              <pre className="max-h-80 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                <code>{code}</code>
              </pre>
            </div>
          ))}

        {/* Prompt Tables */}
        {question.promptTables &&
          question.promptTables.map((tbl, tIdx) => (
            <div key={tIdx} className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-left text-xs sm:text-sm">
                {tbl.headers.length > 0 && (
                  <thead className="bg-slate-100 dark:bg-slate-800">
                    <tr>
                      {tbl.headers.map((h, hIdx) => (
                        <th key={hIdx} className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {tbl.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Exhibit Images */}
        {question.images && question.images.length > 0 && (
          <div className="flex flex-col items-start gap-3 py-1">
            {question.images.map((img, idx) => (
              <SmartImage key={idx} image={img} onOpenLightbox={onOpenLightbox} />
            ))}
          </div>
        )}
      </div>

      {/* Options List for Single & Multiple Choice */}
      {question.type !== 'matching' && (
        <div className="mt-6 space-y-2.5">
          {orderedOptions.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = selectedIds.includes(opt.id);
            const isAnswer = correctSet.has(opt.id);

            let cardClasses =
              'border-slate-200 dark:border-slate-700/90 bg-slate-50/50 dark:bg-slate-800/40 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-slate-800';
            let letterClasses =
              'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300';
            let statusBadge: React.ReactNode = null;

            if (!isSubmitted && isSelected) {
              cardClasses =
                'border-blue-500 dark:border-blue-400 bg-blue-50/80 dark:bg-blue-950/40 ring-1 ring-blue-500/40';
              letterClasses = 'border-blue-600 bg-blue-600 text-white';
            } else if (isSubmitted) {
              if (question.type === 'single') {
                if (isAnswer) {
                  cardClasses =
                    'border-emerald-500 dark:border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30';
                  letterClasses = 'border-emerald-600 bg-emerald-600 text-white';
                  statusBadge = (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Đáp án đúng</span>
                    </span>
                  );
                } else if (isSelected && !isAnswer) {
                  cardClasses =
                    'border-rose-500 dark:border-rose-500 bg-rose-50/90 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 ring-1 ring-rose-500/30';
                  letterClasses = 'border-rose-600 bg-rose-600 text-white';
                  statusBadge = (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Bạn chọn</span>
                    </span>
                  );
                } else {
                  cardClasses =
                    'border-slate-200/70 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 opacity-65';
                }
              } else {
                // Multi-choice states: Correct selected, Wrong selected, Missed correct, Unselected wrong
                if (isSelected && isAnswer) {
                  cardClasses =
                    'border-emerald-500 dark:border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30';
                  letterClasses = 'border-emerald-600 bg-emerald-600 text-white';
                  statusBadge = (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Chọn đúng</span>
                    </span>
                  );
                } else if (isSelected && !isAnswer) {
                  cardClasses =
                    'border-rose-500 dark:border-rose-500 bg-rose-50/90 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 ring-1 ring-rose-500/30';
                  letterClasses = 'border-rose-600 bg-rose-600 text-white';
                  statusBadge = (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Chọn sai</span>
                    </span>
                  );
                } else if (!isSelected && isAnswer) {
                  cardClasses =
                    'border-2 border-dashed border-amber-500 dark:border-amber-400 bg-amber-50/85 dark:bg-amber-950/35 text-amber-950 dark:text-amber-100';
                  letterClasses = 'border-amber-500 bg-amber-500 text-white';
                  statusBadge = (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Đáp án đúng (Bỏ sót)</span>
                    </span>
                  );
                } else {
                  cardClasses =
                    'border-slate-200/70 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 opacity-65';
                }
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isSubmitted}
                onClick={() => {
                  if (question.type === 'single') {
                    onSelectSingle(opt.id);
                  } else {
                    onToggleMulti(opt.id);
                  }
                }}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${cardClasses} ${
                  isSubmitted ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold transition ${
                      question.type === 'multiple' ? 'rounded-md' : 'rounded-full'
                    } ${letterClasses}`}
                  >
                    {!isSubmitted && question.type === 'multiple' && isSelected ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      letter
                    )}
                  </span>
                  <div className="space-y-2">
                    <span className="block whitespace-pre-line text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100 sm:text-[15px]">
                      {opt.text}
                    </span>
                    {opt.image && (
                      <SmartImage
                        image={opt.image}
                        onOpenLightbox={onOpenLightbox}
                        compact
                      />
                    )}
                  </div>
                </div>

                {statusBadge && <div className="mt-0.5 shrink-0">{statusBadge}</div>}
              </button>
            );
          })}

          {/* Submit button for Multi-choice */}
          {question.type === 'multiple' && !isSubmitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Đã chọn <strong className="text-slate-800 dark:text-slate-200">{selectedIds.length}</strong> /{' '}
                {question.requiredSelections} phương án yêu cầu
              </span>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={onSubmitMulti}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Kiểm tra</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Matching / Self-Check Question Controls */}
      {question.type === 'matching' && (
        <div className="mt-6 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/25 p-4">
          {!isRevealed && !isSubmitted ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 sm:text-sm">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Đây là câu hỏi ghép nối / thực hành qua hình ảnh. Hãy quan sát sơ đồ và nhẩm đáp án trước khi mở lời giải.
                </span>
              </div>
              <button
                type="button"
                onClick={onRevealMatching}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-500"
              >
                <Eye className="h-4 w-4" />
                <span>Xem đáp án & Đối chiếu</span>
              </button>
            </div>
          ) : !isSubmitted ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Đối chiếu với phần giải thích bên dưới, kết quả của bạn thế nào?
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onGradeMatching(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 sm:text-sm"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Mình làm đúng</span>
                </button>
                <button
                  type="button"
                  onClick={() => onGradeMatching(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 sm:text-sm"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Làm sai (Cần ôn lại)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Đã ghi nhận kết quả tự đối chiếu cho câu hỏi này.
            </div>
          )}
        </div>
      )}

      {/* Auto-open Explanation Box */}
      {(isSubmitted || isRevealed) && question.explanation && (
        <ExplanationBox explanation={question.explanation} onOpenLightbox={onOpenLightbox} />
      )}
    </div>
  );
};
