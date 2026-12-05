import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Info, X } from 'lucide-react';
import { getKnowMoreArticle } from '../data/knowMoreData';
import type { Language } from '../types/payroll';
import { t } from '../utils/i18n';

interface InfoButtonProps {
  articleId: string;
  onKnowMore: (articleId: string) => void;
  lang: Language;
  className?: string;
}

/**
 * Small (i) button that opens strictly on click (never on hover)
 * and includes a "Know More" redirection button into the Know More blog page.
 */
export const InfoButton: React.FC<InfoButtonProps> = ({
  articleId,
  onKnowMore,
  lang,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const article = getKnowMoreArticle(articleId);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`Info about ${article.term}`}
        aria-expanded={open}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--pt-text-muted)] transition-colors hover:bg-[var(--pt-surface-soft)] hover:text-[var(--pt-text)] focus-visible:outline-2 focus-visible:outline-[var(--pt-accent)]"
      >
        <Info className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={article.term}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-2xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface-elevated)] p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-8 sm:w-72"
        >
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-[var(--pt-text)]">{article.term}</h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close info"
              className="rounded-lg p-1 text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)] hover:text-[var(--pt-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--pt-text-muted)]">
            {article.shortInfo}
          </p>
          {article.formula && (
            <p className="mt-2 rounded-lg bg-[var(--pt-input-bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--pt-accent)]">
              {article.formula}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onKnowMore(article.id);
            }}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--pt-accent)] hover:underline"
          >
            {t(lang, 'knowMore')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
