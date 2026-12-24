import React from 'react';
import { Lightbulb, Terminal } from 'lucide-react';
import type { QuizExplanation, QuizImage } from '../types/quiz';
import { SmartImage } from './SmartImage';

interface ExplanationBoxProps {
  explanation: QuizExplanation;
  onOpenLightbox: (image: QuizImage, resolvedSrc: string) => void;
}

export const ExplanationBox: React.FC<ExplanationBoxProps> = ({ explanation, onOpenLightbox }) => {
  const paragraphs = explanation.text
    ? explanation.text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
    : [];

  return (
    <div className="animate-explanation mt-6 rounded-2xl border border-blue-200/90 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2 text-blue-800 dark:text-blue-300">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300">
          <Lightbulb className="h-4 w-4" />
        </span>
        <h4 className="text-sm font-bold uppercase tracking-wide">Giải thích (Explanation)</h4>
      </div>

      <div className="space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {paragraphs.map((para, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {para}
          </p>
        ))}

        {explanation.bullets && explanation.bullets.length > 0 && (
          <ul className="ml-5 list-disc space-y-1.5 text-slate-800 dark:text-slate-200">
            {explanation.bullets.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        {explanation.tables &&
          explanation.tables.map((tbl, tIdx) => (
            <div key={tIdx} className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-left text-xs">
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

        {explanation.codeBlocks &&
          explanation.codeBlocks.map((code, cIdx) => (
            <div key={cIdx} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
              <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                <span>Cisco IOS CLI / Output</span>
              </div>
              <pre className="max-h-96 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                <code>{code}</code>
              </pre>
            </div>
          ))}

        {explanation.images && explanation.images.length > 0 && (
          <div className="flex flex-wrap gap-3 pt-2">
            {explanation.images.map((img, iIdx) => (
              <SmartImage key={iIdx} image={img} onOpenLightbox={onOpenLightbox} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
