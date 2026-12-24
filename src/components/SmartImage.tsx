import React, { useState } from 'react';
import { ZoomIn, ImageOff } from 'lucide-react';
import type { QuizImage } from '../types/quiz';

interface SmartImageProps {
  image: QuizImage;
  onOpenLightbox?: (image: QuizImage, resolvedSrc: string) => void;
  className?: string;
  compact?: boolean;
}

function resolveAssetSrc(src: string): string {
  if (!src) return '';
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) return src;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = src.startsWith('/') ? src.slice(1) : src;
  return `${normalizedBase}${normalizedPath}`;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  image,
  onOpenLightbox,
  className = '',
  compact = false,
}) => {
  const primarySrc = resolveAssetSrc(image.localSrc) || image.remoteSrc;
  const [currentSrc, setCurrentSrc] = useState<string>(primarySrc);
  const [failed, setFailed] = useState<boolean>(false);

  // Reset state if image object changes across questions
  const [trackedKey, setTrackedKey] = useState<string>(primarySrc);
  if (primarySrc !== trackedKey) {
    setTrackedKey(primarySrc);
    setCurrentSrc(primarySrc);
    setFailed(false);
  }

  const handleError = () => {
    if (currentSrc !== image.remoteSrc && image.remoteSrc) {
      setCurrentSrc(image.remoteSrc);
    } else {
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/50 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
        <ImageOff className="h-4 w-4 shrink-0" />
        <span>Không tải được hình minh hoạ ({image.alt || 'Exhibit'})</span>
      </div>
    );
  }

  return (
    <figure className={`group relative inline-block max-w-full ${className}`}>
      <div
        onClick={(e) => {
          if (onOpenLightbox) {
            e.stopPropagation();
            onOpenLightbox(image, currentSrc);
          }
        }}
        role={onOpenLightbox ? 'button' : undefined}
        tabIndex={onOpenLightbox ? 0 : undefined}
        onKeyDown={(e) => {
          if (onOpenLightbox && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            e.stopPropagation();
            onOpenLightbox(image, currentSrc);
          }
        }}
        title={onOpenLightbox ? 'Bấm để phóng to sơ đồ' : undefined}
        className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white p-2 shadow-sm transition ${
          onOpenLightbox ? 'cursor-zoom-in hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md' : ''
        }`}
      >
        <img
          src={currentSrc}
          alt={image.alt || 'CCNA Exhibit'}
          onError={handleError}
          referrerPolicy="no-referrer"
          loading="lazy"
          className={`mx-auto block h-auto max-w-full rounded-lg object-contain ${
            compact ? 'max-h-44' : 'max-h-[420px]'
          }`}
        />
        {onOpenLightbox && (
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white opacity-85 shadow backdrop-blur-sm transition group-hover:opacity-100 group-hover:bg-blue-600">
            <ZoomIn className="h-3.5 w-3.5" />
            <span>Phóng to</span>
          </span>
        )}
      </div>
      {image.caption && (
        <figcaption className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
          {image.caption}
        </figcaption>
      )}
    </figure>
  );
};
