import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

type Token =
  | { type: 'text'; value: string }
  | { type: 'inline'; value: string }
  | { type: 'display'; value: string };

const LATEX_CMD_REGEX =
  /\\(?:frac|dfrac|tfrac|cfrac|sqrt|nthroot|int|iint|iiint|oint|sum|prod|lim|limsup|liminf|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|exp|det|gcd|max|min|sup|inf|alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|varpi|rho|sigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega|infty|pm|mp|times|div|cdot|ast|star|circ|bullet|leq|le|geq|ge|neq|ne|approx|equiv|sim|simeq|cong|propto|rightarrow|to|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|mapsto|vec|hat|bar|tilde|dot|ddot|overline|underline|overbrace|underbrace|binom|tbinom|dbinom|choose|left|right|big|Big|bigg|Bigg|begin|end|text|textbf|textit|mathrm|mathbf|mathit|mathbb|mathcal|mathfrak|mathsf|mathtt|operatorname|degree|angle|triangle|perp|parallel|subset|subseteq|supset|supseteq|cup|cap|setminus|emptyset|varnothing|in|notin|ni|forall|exists|neg|lnot|land|lor|partial|nabla|hbar|ell|Re|Im|aleph|quad|qquad|,|;|!|\\)(?![a-zA-Z])/;

const HAS_SUPER_SUB_BRACES = /[a-zA-Z0-9)\]}]\s*[\^_]\{[^}]+\}/;

/**
 * Safely render a single LaTeX expression to HTML using KaTeX.
 * Never throws; uses trust: false to prevent unsafe HTML injection.
 */
function renderKatexSafe(expr: string, displayMode: boolean): string {
  try {
    const cleaned = expr.trim();
    if (!cleaned) return '';
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return expr
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

/**
 * Checks whether an entire string looks like a standalone bare LaTeX formula
 * (common in Excel option cells like "\frac{1}{2}" or "x^{2} + 3x - 4 = 0" without $...$).
 */
function isStandaloneBareLatex(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (!LATEX_CMD_REGEX.test(trimmed) && !HAS_SUPER_SUB_BRACES.test(trimmed)) {
    return false;
  }
  // If it starts with \begin{...} and ends with \end{...}, treat as display/inline LaTeX directly
  if (/^\\begin\{[a-zA-Z*]+\}[\s\S]*\\end\{[a-zA-Z*]+\}$/.test(trimmed)) {
    return true;
  }
  // Strip LaTeX commands and braces to see how many ordinary prose words remain
  const withoutLatex = trimmed
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[\^_{}()[\]=+\-*/<>|,.:;0-9]/g, ' ')
    .trim();
  const proseWords = withoutLatex
    .split(/\s+/)
    .filter((w) => w.length >= 3 && /^[a-zA-ZÀ-ÿ]+$/.test(w));

  // If there are at most 1 short word (e.g. units like "cm", "rad", "dan"), render entire cell as math
  return proseWords.length <= 1;
}

/**
 * Finds the matching closing brace '}' starting from openIdx where text[openIdx] === '{'.
 */
function findClosingBrace(text: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    if (text[i] === '\\' && i + 1 < text.length) {
      i++;
      continue;
    }
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return text.length - 1;
}

/**
 * Splits plain text that has NO explicit $...$ delimiters, extracting bare LaTeX spans
 * (like "\frac{1}{2}", "\sqrt{x^2+1}", "\begin{matrix}...\end{matrix}", "x^{2}")
 * mixed inside normal Indonesian/English prose.
 */
function tokenizeBareLatexInProse(text: string): Token[] {
  if (!LATEX_CMD_REGEX.test(text) && !HAS_SUPER_SUB_BRACES.test(text)) {
    return [{ type: 'text', value: text }];
  }

  if (isStandaloneBareLatex(text)) {
    const isBlockEnv = /\\begin\{(?:aligned|align\*?|gather\*?|cases|pmatrix|bmatrix|vmatrix|matrix|array)\}/.test(
      text
    );
    return [{ type: isBlockEnv ? 'display' : 'inline', value: text.trim() }];
  }

  const tokens: Token[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const remaining = text.slice(cursor);

    // 1. Check for \begin{env}...\end{env}
    const envMatch = remaining.match(/\\begin\{([a-zA-Z*]+)\}/);
    const cmdMatch = remaining.match(LATEX_CMD_REGEX);
    const supMatch = remaining.match(HAS_SUPER_SUB_BRACES);

    // Pick whichever LaTeX construct appears earliest
    let nextIdx = -1;
    let kind: 'env' | 'cmd' | 'sup' = 'cmd';

    if (envMatch && envMatch.index !== undefined) {
      nextIdx = envMatch.index;
      kind = 'env';
    }
    if (cmdMatch && cmdMatch.index !== undefined && (nextIdx === -1 || cmdMatch.index < nextIdx)) {
      nextIdx = cmdMatch.index;
      kind = 'cmd';
    }
    if (supMatch && supMatch.index !== undefined && (nextIdx === -1 || supMatch.index < nextIdx)) {
      nextIdx = supMatch.index;
      kind = 'sup';
    }

    if (nextIdx === -1) {
      tokens.push({ type: 'text', value: remaining });
      break;
    }

    if (nextIdx > 0) {
      tokens.push({ type: 'text', value: remaining.slice(0, nextIdx) });
    }

    const absStart = cursor + nextIdx;

    if (kind === 'env' && envMatch) {
      const envName = envMatch[1];
      const endTag = `\\end{${envName}}`;
      const endPos = text.indexOf(endTag, absStart);
      if (endPos !== -1) {
        const exprEnd = endPos + endTag.length;
        tokens.push({ type: 'display', value: text.slice(absStart, exprEnd) });
        cursor = exprEnd;
        continue;
      }
    }

    if (kind === 'sup' && supMatch) {
      const exprEnd = absStart + supMatch[0].length;
      tokens.push({ type: 'inline', value: text.slice(absStart, exprEnd) });
      cursor = exprEnd;
      continue;
    }

    // Consume a LaTeX command + any optional [...] and {...} arguments + chained ^/_ scripts
    let pos = absStart;
    if (text[pos] === '\\') {
      pos++;
      if (pos < text.length && /[a-zA-Z]/.test(text[pos])) {
        while (pos < text.length && /[a-zA-Z]/.test(text[pos])) pos++;
      } else if (pos < text.length) {
        pos++;
      }

      // Consume optional [arg] (e.g. \sqrt[3]{8}) and {arg1}{arg2} (e.g. \frac{a}{b})
      let consumedArgs = true;
      while (consumedArgs && pos < text.length) {
        consumedArgs = false;
        // Skip optional single whitespace before brace/bracket
        let look = pos;
        while (look < text.length && text[look] === ' ') look++;

        if (look < text.length && text[look] === '[') {
          const closeBracket = text.indexOf(']', look + 1);
          if (closeBracket !== -1) {
            pos = closeBracket + 1;
            consumedArgs = true;
            continue;
          }
        }
        if (look < text.length && text[look] === '{') {
          pos = findClosingBrace(text, look) + 1;
          consumedArgs = true;
          continue;
        }
        if (look < text.length && (text[look] === '^' || text[look] === '_')) {
          pos = look + 1;
          if (pos < text.length && text[pos] === '{') {
            pos = findClosingBrace(text, pos) + 1;
          } else if (pos < text.length) {
            pos++;
          }
          consumedArgs = true;
        }
      }
    } else {
      pos++;
    }

    const expr = text.slice(absStart, pos);
    tokens.push({ type: 'inline', value: expr });
    cursor = pos;
  }

  return tokens;
}

/**
 * Tokenizes a string into plain text, inline math ($...$, \(...\)),
 * display math ($$...$$, \[...\]), and auto-detected bare LaTeX spans.
 */
function tokenizeMathText(input: string): Token[] {
  if (!input) return [];

  const tokens: Token[] = [];
  let i = 0;
  let plainBuf = '';

  const flushPlain = () => {
    if (!plainBuf) return;
    tokens.push(...tokenizeBareLatexInProse(plainBuf));
    plainBuf = '';
  };

  while (i < input.length) {
    // Escaped dollar sign \$ -> literal $
    if (input[i] === '\\' && input[i + 1] === '$') {
      plainBuf += '$';
      i += 2;
      continue;
    }

    // Display math: $$ ... $$
    if (input[i] === '$' && input[i + 1] === '$') {
      const closeIdx = input.indexOf('$$', i + 2);
      if (closeIdx !== -1) {
        flushPlain();
        tokens.push({ type: 'display', value: input.slice(i + 2, closeIdx) });
        i = closeIdx + 2;
        continue;
      }
    }

    // Display math: \[ ... \]
    if (input[i] === '\\' && input[i + 1] === '[') {
      const closeIdx = input.indexOf('\\]', i + 2);
      if (closeIdx !== -1) {
        flushPlain();
        tokens.push({ type: 'display', value: input.slice(i + 2, closeIdx) });
        i = closeIdx + 2;
        continue;
      }
    }

    // Inline math: \( ... \)
    if (input[i] === '\\' && input[i + 1] === '(') {
      const closeIdx = input.indexOf('\\)', i + 2);
      if (closeIdx !== -1) {
        flushPlain();
        tokens.push({ type: 'inline', value: input.slice(i + 2, closeIdx) });
        i = closeIdx + 2;
        continue;
      }
    }

    // Inline math: $ ... $ (guard against currency like "$50 dan $100")
    if (input[i] === '$' && input[i + 1] !== '$') {
      let closeIdx = -1;
      for (let j = i + 1; j < input.length; j++) {
        if (input[j] === '\\') {
          j++;
          continue;
        }
        if (input[j] === '\n') {
          // Inline $ math shouldn't cross double newlines
          if (input[j + 1] === '\n') break;
        }
        if (input[j] === '$') {
          closeIdx = j;
          break;
        }
      }

      if (closeIdx !== -1) {
        const inner = input.slice(i + 1, closeIdx);
        const looksLikeCurrency =
          /^\s*\d[\d.,]*\s*(?:rb|ribu|jt|juta|k|m|usd|idr|dollar|dolar|rupiah)?\s*$/i.test(inner) &&
          /[a-zA-Z]/.test(input.slice(closeIdx + 1, closeIdx + 6));
        const startsOrEndsWithSpaceOnly = inner.trim().length === 0;

        if (!looksLikeCurrency && !startsOrEndsWithSpaceOnly) {
          flushPlain();
          tokens.push({ type: 'inline', value: inner });
          i = closeIdx + 1;
          continue;
        }
      }
    }

    plainBuf += input[i];
    i++;
  }

  flushPlain();
  return tokens;
}

/**
 * Renders text that may contain LaTeX expressions ($...$, $$...$$, \(...\), \[...\],
 * or bare LaTeX commands like \frac{1}{2}, \sqrt{x}) using KaTeX safely.
 */
export const MathText: React.FC<MathTextProps> = React.memo(({ text, className }) => {
  const safeText = typeof text === 'string' ? text : text == null ? '' : String(text);

  const renderedTokens = useMemo(() => {
    if (!safeText) return [];
    try {
      const tokens = tokenizeMathText(safeText);
      return tokens.map((tok) => {
        if (tok.type === 'text') {
          return { type: 'text' as const, content: tok.value };
        }
        return {
          type: tok.type,
          html: renderKatexSafe(tok.value, tok.type === 'display'),
        };
      });
    } catch {
      return [{ type: 'text' as const, content: safeText }];
    }
  }, [safeText]);

  if (!safeText) return null;

  // Fast path when there's only a single plain text token
  if (renderedTokens.length === 1 && renderedTokens[0].type === 'text') {
    return className ? <span className={className}>{renderedTokens[0].content}</span> : <>{renderedTokens[0].content}</>;
  }

  return (
    <span className={`math-text-root ${className || ''}`}>
      {renderedTokens.map((tok, idx) => {
        if (tok.type === 'text') {
          return <React.Fragment key={idx}>{tok.content}</React.Fragment>;
        }
        if (tok.type === 'display') {
          return (
            <span
              key={idx}
              className="math-display-block block my-1.5 overflow-x-auto max-w-full"
              dangerouslySetInnerHTML={{ __html: tok.html }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="math-inline-span inline-block align-middle max-w-full overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: tok.html }}
          />
        );
      })}
    </span>
  );
});

MathText.displayName = 'MathText';
