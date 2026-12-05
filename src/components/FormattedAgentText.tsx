import type { ReactNode } from 'react';

interface FormattedAgentTextProps {
  text: string;
  isError?: boolean;
}

function hasUrdu(str: string): boolean {
  return /[\u0600-\u06FF]/.test(str);
}

function renderInlineTokens(line: string, keyPrefix: string): ReactNode[] {
  // Matches **bold**, __bold__, `code`, *italic*, or [label](https://...)
  const tokenRegex =
    /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--ink-1)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="font-mono text-[13px] bg-[var(--bg-app)] text-[var(--ink-1)] px-1.5 py-0.5 rounded-[6px] border border-[var(--border)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic text-[var(--ink-2)]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--accent-strong)] font-medium underline underline-offset-2 hover:text-[var(--ink-1)] transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

export function FormattedAgentText({ text, isError = false }: FormattedAgentTextProps) {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return null;

  const lines = normalized.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-t border-[var(--border)] my-3.5" />);
      i += 1;
      continue;
    }

    // Heading (#, ##, ###, ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].replace(/\*\*([^*]+)\*\*/g, '$1');
      const isUrdu = hasUrdu(content);
      const sizeClass =
        level <= 2
          ? 'text-[20px] font-medium text-[var(--ink-1)]'
          : 'text-[16px] font-medium text-[var(--ink-1)]';
      blocks.push(
        <h4
          key={`h-${i}`}
          dir={isUrdu ? 'rtl' : 'ltr'}
          className={`font-display ${sizeClass} pt-2 first:pt-0 ${isUrdu ? 'font-urdu' : ''}`}
        >
          {renderInlineTokens(content, `h-${i}`)}
        </h4>
      );
      i += 1;
      continue;
    }

    // Markdown table (zebra-free, thin dividers, muted uppercase header)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="overflow-x-auto scroll-fade-x border border-[var(--border)] rounded-[18px] my-2.5 bg-[var(--surface)]"
        >
          <table className="w-full text-[13px]">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-app)]/50">
              <tr>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-4 py-3 text-left text-[11px] uppercase tracking-wider font-medium text-[var(--muted)] whitespace-nowrap"
                  >
                    {renderInlineTokens(h, `th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-4 py-3 text-[var(--ink-2)] tabular-nums"
                    >
                      {renderInlineTokens(row[cIdx] ?? '', `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list (- , * , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIndex = i;
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      const rtlList = items.some(hasUrdu);
      blocks.push(
        <ul
          key={`ul-${startIndex}`}
          dir={rtlList ? 'rtl' : 'ltr'}
          className={`space-y-1.5 list-disc ps-5 text-[15px] sm:text-[16px] leading-[1.6] ${
            rtlList ? 'font-urdu' : ''
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx} className={isError ? 'text-[var(--danger)]' : 'text-[var(--ink-2)]'}>
              {renderInlineTokens(item, `ul-${startIndex}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. , 1) )
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIndex = i;
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      const rtlList = items.some(hasUrdu);
      blocks.push(
        <ol
          key={`ol-${startIndex}`}
          dir={rtlList ? 'rtl' : 'ltr'}
          className={`space-y-1.5 list-decimal ps-5 text-[15px] sm:text-[16px] leading-[1.6] ${
            rtlList ? 'font-urdu' : ''
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx} className={isError ? 'text-[var(--danger)]' : 'text-[var(--ink-2)]'}>
              {renderInlineTokens(item, `ol-${startIndex}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blockquote (> )
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      const startIndex = i;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const quoteText = quoteLines.join(' ');
      const isUrdu = hasUrdu(quoteText);
      blocks.push(
        <div
          key={`bq-${startIndex}`}
          dir={isUrdu ? 'rtl' : 'ltr'}
          className={`bg-[var(--accent-soft)]/80 border border-[var(--accent)] rounded-[16px] px-4 py-3 text-[14px] text-[var(--ink-1)] leading-relaxed ${
            isUrdu ? 'font-urdu' : ''
          }`}
        >
          {renderInlineTokens(quoteText, `bq-${startIndex}`)}
        </div>
      );
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [];
    const startIndex = i;
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|(-{3,}|\*{3,}|_{3,})$)/.test(cur) ||
        (cur.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }

    const paraText = paraLines.join(' ');
    const isUrdu = hasUrdu(paraText);
    blocks.push(
      <p
        key={`p-${startIndex}`}
        dir={isUrdu ? 'rtl' : 'ltr'}
        className={`text-[15px] sm:text-[16px] leading-[1.6] ${isUrdu ? 'font-urdu' : ''} ${
          isError ? 'text-[var(--danger)]' : 'text-[var(--ink-2)]'
        }`}
      >
        {renderInlineTokens(paraText, `p-${startIndex}`)}
      </p>
    );
  }

  return <div className="space-y-3.5">{blocks}</div>;
}
