import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { KNOW_MORE_ARTICLES } from '../data/knowMoreData';
import type { Language } from '../types/payroll';
import { t } from '../utils/i18n';

interface KnowMoreViewProps {
  initialArticleId?: string;
  lang: Language;
  onBack: () => void;
}

export const KnowMoreView: React.FC<KnowMoreViewProps> = ({
  initialArticleId,
  lang,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>(
    initialArticleId || KNOW_MORE_ARTICLES[0].id,
  );

  useEffect(() => {
    if (initialArticleId) {
      setActiveId(initialArticleId);
      const el = document.getElementById(`article-${initialArticleId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialArticleId]);

  const filtered = KNOW_MORE_ARTICLES.filter((a) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      a.term.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.shortInfo.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] px-3 text-xs font-semibold text-[var(--pt-text)] hover:border-[var(--pt-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t(lang, 'back')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
              {t(lang, 'knowMoreTitle')}
            </h1>
            <p className="text-xs text-[var(--pt-text-muted)]">
              Clear explanations of salary components, EPF rules, and payroll math
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pt-text-muted)]" />
          <input
            type="search"
            placeholder="Search payroll terms..."
            aria-label="Search Know More articles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pt-input h-10 w-full rounded-xl pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Quick Topic Nav */}
      <div className="flex flex-wrap gap-2">
        {KNOW_MORE_ARTICLES.map((art) => (
          <button
            key={art.id}
            type="button"
            onClick={() => {
              setActiveId(art.id);
              document
                .getElementById(`article-${art.id}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeId === art.id
                ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                : 'border-[var(--pt-border)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]'
            }`}
          >
            {art.term}
          </button>
        ))}
      </div>

      {/* Articles Feed */}
      <div className="space-y-4">
        {filtered.map((article) => {
          const isHighlighted = activeId === article.id;
          return (
            <article
              key={article.id}
              id={`article-${article.id}`}
              className={`pt-card rounded-2xl p-5 transition-colors ${
                isHighlighted ? 'border-[var(--pt-accent)]' : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--pt-text-muted)]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--pt-accent)]" />
                <span>{article.category}</span>
                <span aria-hidden="true">·</span>
                <span>{article.readTime}</span>
              </div>

              <h2 className="font-display mt-1.5 text-lg font-bold text-[var(--pt-text)]">
                {article.term}
              </h2>

              <p className="mt-2 text-sm font-medium text-[var(--pt-text)]">{article.shortInfo}</p>

              {article.formula && (
                <div className="mt-3 rounded-xl bg-[var(--pt-input-bg)] px-3.5 py-2.5 font-mono text-xs text-[var(--pt-accent)]">
                  {article.formula}
                </div>
              )}

              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--pt-text-muted)]">
                {article.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="mt-3 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/50 px-3.5 py-2.5 text-xs text-[var(--pt-text)]">
                <strong className="text-[var(--pt-accent)]">Example: </strong>
                {article.example}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
