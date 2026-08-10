import { useEffect, useState } from 'react';

interface Props {
  emoji: string;
  onAnimationEnd?: () => void;
}

// Detects if a string is a single emoji
export function isSingleEmoji(text: string): string | null {
  const emojiRegex = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)$/u;
  const trimmed = text.trim();
  if (emojiRegex.test(trimmed)) return trimmed;
  return null;
}

export default function MegaEmoji({ emoji, onAnimationEnd }: Props) {
  const [phase, setPhase] = useState<'entering' | 'idle' | 'exiting'>('entering');

  useEffect(() => {
    const enterTimer = setTimeout(() => setPhase('idle'), 500);
    return () => clearTimeout(enterTimer);
  }, []);

  useEffect(() => {
    if (phase === 'exiting') {
      const exitTimer = setTimeout(() => onAnimationEnd?.(), 400);
      return () => clearTimeout(exitTimer);
    }
  }, [phase, onAnimationEnd]);

  // Auto exit after 5 seconds in idle
  useEffect(() => {
    if (phase === 'idle') {
      const idleTimer = setTimeout(() => setPhase('exiting'), 5000);
      return () => clearTimeout(idleTimer);
    }
  }, [phase]);

  return (
    <div className={`mega-emoji mega-emoji-${phase}`}>
      <span className="mega-emoji-char">{emoji}</span>
      <div className="mega-emoji-particles">
        {Array.from({ length: 6 }).map((_, i) => (
          <span
            key={i}
            className="mega-particle"
            style={{
              '--angle': `${i * 60}deg`,
              '--delay': `${i * 0.05}s`,
            } as React.CSSProperties}
          >
            {['✨', '⭐', '💫', '🌟', '✨', '⭐'][i]}
          </span>
        ))}
      </div>
    </div>
  );
}
