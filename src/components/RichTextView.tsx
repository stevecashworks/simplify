import type { ReactNode } from 'react';
import { safeHref } from '../lib/seo';

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        if (href) {
          nodes.push(
            <a
              key={key++}
              href={href}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="underline underline-offset-4 transition-opacity hover:opacity-80"
              style={{ color: 'var(--accent-text)' }}
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          nodes.push(linkMatch[1]);
        }
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function RichTextView({ content, className = '' }: { content: string; className?: string }) {
  if (!content || !content.trim()) return null;

  const blocks = content.split(/\n{2,}/);

  return (
    <div className={`space-y-4 leading-relaxed ${className}`} style={{ color: 'var(--text-secondary)' }}>
      {blocks.map((rawBlock, idx) => {
        const block = rawBlock.trim();
        if (!block) return null;

        if (block.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="pt-2 text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {renderInline(block.slice(4))}
            </h4>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="pt-3 text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {renderInline(block.slice(3))}
            </h3>
          );
        }

        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        if (isBulletList) {
          return (
            <ul key={idx} className="list-disc space-y-2 pl-5">
              {lines.map((line, i) => (
                <li key={i}>{renderInline(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
