import React, { useEffect, useState } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, ExternalLink } from 'lucide-react';
import type { QuizImage } from '../types/quiz';

interface ImageLightboxProps {
  image: QuizImage | null;
  resolvedSrc: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ image, resolvedSrc, onClose }) => {
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    setScale(1);
  }, [resolvedSrc]);

  useEffect(() => {
    if (!image) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(3, +(s + 0.25).toFixed(2)));
      if (e.key === '-') setScale((s) => Math.max(0.5, +(s - 0.25).toFixed(2)));
      if (e.key === '0') setScale(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Phóng to hình ảnh sơ đồ mạng"
    >
      {/* Top Toolbar */}
      <div
        className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3 text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="truncate pr-4 text-sm font-medium text-slate-200">
          {image.caption || image.alt || 'Sơ đồ mạng / Exhibit'}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.5, +(s - 0.25).toFixed(2)))}
            className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            title="Thu nhỏ (-)"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[56px] text-center text-xs font-semibold text-slate-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(3, +(s + 0.25).toFixed(2)))}
            className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            title="Phóng to (+)"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            title="Khôi phục kích thước gốc"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <a
            href={resolvedSrc}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            title="Mở ảnh ở tab mới"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <X className="h-4 w-4" />
            <span>Đóng</span>
          </button>
        </div>
      </div>

      {/* Zoomable Image Canvas */}
      <div
        className="flex flex-1 items-center justify-center overflow-auto p-6"
        onWheel={(e) => {
          if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.15 : -0.15;
            setScale((s) => Math.min(3, Math.max(0.5, +(s + delta).toFixed(2))));
          }
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="rounded-xl bg-white p-3 shadow-2xl transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <img
            src={resolvedSrc}
            alt={image.alt || 'CCNA Exhibit'}
            referrerPolicy="no-referrer"
            className="block max-h-[80vh] max-w-[90vw] object-contain"
          />
        </div>
      </div>
    </div>
  );
};
