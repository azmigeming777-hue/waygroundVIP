import React from 'react';

interface RichGodTextProps {
  text?: string | null;
  className?: string;
  badgeSizeClass?: string;
}

const BADGE_TOKEN_REGEX = /\[badge:([a-zA-Z0-9_.-]+\.(?:png|jpg|jpeg|webp|gif|svg))\]/gi;

/**
 * Safe inline parser for God/Moderator text containing [badge:filename.png] tokens.
 * Renders inline <img> elements pointing directly to /custom-badges/filename.png
 * without dangerouslySetInnerHTML.
 */
export const RichGodText: React.FC<RichGodTextProps> = React.memo(
  ({
    text,
    className = '',
    badgeSizeClass = 'w-5 h-5',
  }) => {
    if (!text) return null;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    const regex = new RegExp(BADGE_TOKEN_REGEX.source, 'gi');
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }
      const rawFilename = match[1];
      const safeFilename = rawFilename.replace(/[^a-zA-Z0-9_.-]/g, '');
      if (safeFilename) {
        parts.push(
          <img
            key={`badge-${match.index}-${safeFilename}`}
            src={`/custom-badges/${safeFilename}`}
            alt={safeFilename}
            title={`Custom Badge Emoji (${safeFilename})`}
            className={`inline-block align-middle mx-0.5 object-contain select-none shrink-0 ${badgeSizeClass}`}
            loading="lazy"
            decoding="async"
          />
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return <span className={`inline break-words leading-relaxed ${className}`}>{parts}</span>;
  }
);
RichGodText.displayName = 'RichGodText';

export default RichGodText;
