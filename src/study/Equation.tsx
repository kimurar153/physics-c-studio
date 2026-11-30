import { useMemo } from 'react';
import { renderInline, renderMarkdown } from './markdown';

/** A block of Markdown with KaTeX math. Content comes only from this repo (see markdown.ts). */
export function Markdown({ text }: { text: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return <div className="prose-unit" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Inline Markdown with math, for question prompts and choices. */
export function InlineMarkdown({ text }: { text: string }) {
  const html = useMemo(() => renderInline(text), [text]);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
