// Markdown to HTML with KaTeX math. No React here, so it can be tested in Node.
//
// Math: $...$ inline (may wrap across one line break), $$...$$ as a display equation, on its own
// lines or inside a sentence. An opening $ must be followed by a non-space and a closing $ must
// follow a non-space and not precede a digit, so "$5 and $6" stays text. Neither kind may
// contain a blank line or another $, so a missing closer cannot swallow later paragraphs.
//
// KaTeX renders with throwOnError off, so a typo shows as red source instead of breaking the page.
// contentProblems() finds such typos, and the content test fails on them.
//
// The HTML is inserted into the page as-is. Every Markdown file comes from this repo
// (src/content), never from users; raw HTML is escaped and only https links become links.

import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Marked, type Token, type TokenizerAndRendererExtension } from 'marked';

export function renderMath(tex: string, displayMode: boolean, throwOnError = false): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError,
    strict: 'ignore',
    output: 'htmlAndMathml',
    // Commands such as \href are never trusted. KaTeX would show them in red, so the check fails.
    trust: ({ command }) => {
      if (throwOnError) throw new Error(`${command} is not allowed`);
      return false;
    },
  });
}

/** Body of a math span: escaped characters, or anything but $ and a blank line. */
const BODY = String.raw`((?:\\[\s\S]|(?!\n[ \t]*\n)[^$\\])+?)`;
const BLOCK = new RegExp(String.raw`^ {0,3}\$\$${BODY}\$\$[ \t]*([.,;:]?)[ \t]*(?:\n+|$)`);
const INLINE_DISPLAY = new RegExp(String.raw`^\$\$${BODY}\$\$`);
const INLINE = new RegExp(String.raw`^\$(?![\s$])${BODY}(?<!\s)\$(?![\d$])`);

const blockMath: TokenizerAndRendererExtension = {
  name: 'blockMath',
  level: 'block',
  // Only a $$ that starts a line may interrupt a paragraph.
  start: (src) => {
    const i = src.search(/\n {0,3}\$\$/);
    return i < 0 ? undefined : i + 1;
  },
  tokenizer(src) {
    const m = src.match(BLOCK);
    // Keep the sentence's punctuation with the equation.
    return m ? { type: 'blockMath', raw: m[0], tex: m[1].trim() + m[2] } : undefined;
  },
  renderer: (token) => `<div class="math-block">${renderMath(token.tex as string, true)}</div>\n`,
};

const inlineMath: TokenizerAndRendererExtension = {
  name: 'inlineMath',
  level: 'inline',
  start: (src) => {
    const i = src.indexOf('$');
    return i < 0 ? undefined : i;
  },
  tokenizer(src) {
    const d = src.match(INLINE_DISPLAY);
    if (d) return { type: 'inlineMath', raw: d[0], tex: d[1].trim(), display: true };
    const m = src.match(INLINE);
    return m ? { type: 'inlineMath', raw: m[0], tex: m[1].replace(/\n/g, ' '), display: false } : undefined;
  },
  renderer: (token) => renderMath(token.tex as string, token.display as boolean),
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const safeLink = (href: string) => /^https:\/\//.test(href);

const md = new Marked({ gfm: true, breaks: false });
md.use({
  extensions: [blockMath, inlineMath],
  renderer: {
    // Unit files should not need raw HTML; show it as text rather than inserting it.
    html: ({ text }) => escapeHtml(text),
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      if (!safeLink(href)) return text;
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
    },
    // Content has no images; show the alt text rather than loading anything.
    image: ({ text }) => escapeHtml(text),
  },
});

/** Render a Markdown block (paragraphs, lists, math blocks). */
export const renderMarkdown = (text: string): string => md.parse(text, { async: false }) as string;

/** Render inline Markdown only (for question prompts and choices). */
export const renderInline = (text: string): string => md.parseInline(text, { async: false }) as string;

/**
 * Problems a student would see in rendered content: TeX that KaTeX cannot parse, a dollar sign
 * left over from unbalanced math, raw HTML, images, and links that are not https.
 */
export function contentProblems(text: string, inline = false): string[] {
  const problems: string[] = [];
  const tokens = inline ? md.Lexer.lexInline(text, md.defaults) : md.lexer(text);
  md.walkTokens(tokens, (token: Token) => {
    const t = token as Token & { tex?: string; display?: boolean; text?: string; tokens?: Token[]; href?: string };
    if (t.type === 'blockMath' || t.type === 'inlineMath') {
      try {
        renderMath(t.tex!, t.type === 'blockMath' || t.display === true, true);
      } catch (e) {
        problems.push(`TeX error in "${t.tex}": ${(e as Error).message}`);
      }
    } else if (t.type === 'text' && !t.tokens && t.text?.includes('$')) {
      problems.push(`Stray $ in "${t.text.trim().slice(0, 60)}". Check the math delimiters, or write \\$ for a dollar sign.`);
    } else if (t.type === 'code' && t.text?.includes('$')) {
      problems.push(`Math inside a code block: "${t.text.trim().slice(0, 60)}". Indent it less than four spaces.`);
    } else if (t.type === 'html') problems.push('Raw HTML is not allowed.');
    else if (t.type === 'image') problems.push('Images are not supported.');
    else if (t.type === 'link' && !safeLink(t.href ?? '')) problems.push(`Link "${t.href}" must start with https://.`);
  });
  return problems;
}
