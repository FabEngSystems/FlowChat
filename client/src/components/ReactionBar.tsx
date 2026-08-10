import { useState, useRef, useEffect } from 'react';
import type { ReactionGroup, User } from '../types';

interface Props {
  reactions: ReactionGroup[];
  messageId: string;
  onAddReaction: (emoji: string) => void;
  onRemoveReaction: (emoji: string) => void;
  isOwn: boolean;
}

const QUICK_EMOJIS = ['👍', '❤️', '😄', '😮', '😢', '🙏'];

export default function ReactionBar({ reactions, messageId, onAddReaction, onRemoveReaction, isOwn }: Props) {
  const [showPicker, setShowPicker] = useState(false);
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const [burstParticles, setBurstParticles] = useState<Array<{ id: number; emoji: string; x: number; y: number; delay: number }>>([]);
  const pickerRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const particleIdRef = useRef(0);

  // Close picker when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node) &&
          btnRef.current && !btnRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const triggerBurst = (emoji: string, clientX?: number, clientY?: number) => {
    const particles = [];
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 360;
      const distance = 40 + Math.random() * 50;
      const x = Math.cos((angle * Math.PI) / 180) * distance;
      const y = Math.sin((angle * Math.PI) / 180) * distance;
      particles.push({
        id: particleIdRef.current++,
        emoji,
        x: clientX ? x : x,
        y: clientY ? y : y,
        delay: i * 30,
      });
    }
    setBurstParticles(particles);
    setBurstEmoji(emoji);
    setTimeout(() => {
      setBurstParticles([]);
      setBurstEmoji(null);
    }, 800);
  };

  const handleEmojiClick = (emoji: string, e?: React.MouseEvent) => {
    const reacted = reactions.find((r) => r.emoji === emoji && r.hasReacted);
    if (reacted) {
      onRemoveReaction(emoji);
    } else {
      onAddReaction(emoji);
      triggerBurst(emoji, e?.clientX, e?.clientY);
    }
    setShowPicker(false);
  };

  if (reactions.length === 0 && !showPicker) {
    return (
      <div className="reaction-bar">
        <button
          ref={btnRef}
          className="reaction-add-btn"
          onClick={(e) => {
            e.stopPropagation();
            setShowPicker(!showPicker);
          }}
          title="Add reaction"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 14s1.5 2 4 2 4-2 4-2" />
            <line x1="9" y1="9" x2="9.01" y2="9" />
            <line x1="15" y1="9" x2="15.01" y2="9" />
          </svg>
        </button>
        {showPicker && (
          <EmojiPickerPopover
            pickerRef={pickerRef}
            onSelect={(emoji, e) => handleEmojiClick(emoji, e)}
            onClose={() => setShowPicker(false)}
          />
        )}
        {burstParticles.map((p) => (
          <span
            key={p.id}
            className="burst-particle"
            style={{
              '--x': `${p.x}px`,
              '--y': `${p.y}px`,
              animationDelay: `${p.delay}ms`,
            } as React.CSSProperties}
          >
            {p.emoji}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={`reaction-bar ${isOwn ? 'reaction-bar-own' : ''}`}>
      <div className="reaction-list">
        {reactions.map((r) => (
          <button
            key={r.emoji}
            className={`reaction-chip ${r.hasReacted ? 'reacted' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              handleEmojiClick(r.emoji, e);
            }}
            title={r.users.map((u: any) => u.name || u).join(', ')}
          >
            <span className="reaction-emoji">{r.emoji}</span>
            <span className="reaction-count">{r.count}</span>
          </button>
        ))}
        <button
          ref={btnRef}
          className="reaction-add-btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            setShowPicker(!showPicker);
          }}
          title="Add reaction"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {showPicker && (
        <EmojiPickerPopover
          pickerRef={pickerRef}
          onSelect={(emoji, e) => handleEmojiClick(emoji, e)}
          onClose={() => setShowPicker(false)}
        />
      )}

      {burstParticles.map((p) => (
        <span
          key={p.id}
          className="burst-particle"
          style={{
            '--x': `${p.x}px`,
            '--y': `${p.y}px`,
            animationDelay: `${p.delay}ms`,
          } as React.CSSProperties}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  );
}

// Emoji Picker Popover
const EMOJI_CATEGORIES = [
  {
    name: 'Frequent',
    emojis: ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '🎉', '💯', '✨'],
  },
  {
    name: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '🥲', '☺️', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥴', '😵', '😶', '😐', '😑'],
  },
  {
    name: 'Gestures',
    emojis: ['👍', '👎', '👊', '✊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✌️', '🤟', '🤘', '👌', '🤌', '🤏', '🖕', '💅', '👋', '🤚', '🖐️', '✋', '🫶'],
  },
  {
    name: 'Hearts',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️'],
  },
  {
    name: 'Nature',
    emojis: ['🔥', '⭐', '🌟', '✨', '💫', '🎉', '🎊', '🎈', '🎁', '🏆', '👑', '💎', '🌈', '☀️', '🌙', '⭐', '🌊', '🔥', '🍀', '🌺'],
  },
];

function EmojiPickerPopover({
  pickerRef,
  onSelect,
  onClose,
}: {
  pickerRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (emoji: string, e?: React.MouseEvent) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(0);

  const filtered = search
    ? EMOJI_CATEGORIES.flatMap((c) => c.emojis).filter((e) => e.includes(search))
    : null;

  return (
    <div className="emoji-picker" ref={pickerRef} onClick={(e) => e.stopPropagation()}>
      <div className="emoji-picker-search">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder="Search emojis..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
      </div>

      {search && filtered ? (
        <div className="emoji-picker-grid">
          {filtered.map((emoji) => (
            <button
              key={emoji}
              className="emoji-option"
              onClick={(e) => onSelect(emoji, e)}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="emoji-picker-categories">
            {EMOJI_CATEGORIES.map((cat, i) => (
              <button
                key={cat.name}
                className={`emoji-category-tab ${i === activeCategory ? 'active' : ''}`}
                onClick={() => setActiveCategory(i)}
              >
                {cat.emojis[0]}
              </button>
            ))}
          </div>
          <div className="emoji-picker-grid">
            {EMOJI_CATEGORIES[activeCategory].emojis.map((emoji) => (
              <button
                key={emoji}
                className="emoji-option"
                onClick={(e) => onSelect(emoji, e)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
