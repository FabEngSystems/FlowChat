import { useState, useRef, useCallback, useEffect } from 'react';

const GIPHY_API_KEY = 'GlVGYHkrQ7N4MqFeKDP66k3ADGXpn5Fw'; // Public beta key

interface GifResult {
  id: string;
  images: {
    fixed_height: { url: string; width: string; height: string };
    fixed_width: { url: string; width: string; height: string };
  };
  title: string;
}

interface Props {
  searchTerm: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

export default function GifPicker({ searchTerm, onSelect, onClose }: Props) {
  const [query, setQuery] = useState(searchTerm);
  const [results, setResults] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [trending, setTrending] = useState<GifResult[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const searchGifs = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(q)}&limit=20&rating=g`
      );
      const data = await res.json();
      setResults(data.data || []);
    } catch (err) {
      console.error('GIF search failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTrending = useCallback(async () => {
    try {
      const res = await fetch(
        `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=20&rating=g`
      );
      const data = await res.json();
      setTrending(data.data || []);
    } catch (err) {
      console.error('Failed to load trending GIFs:', err);
    }
  }, []);

  // Load trending on mount
  useEffect(() => { loadTrending(); }, [loadTrending]);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchGifs(value), 400);
  };

  const displayGifs = query.trim() ? results : trending;

  return (
    <div className="gif-picker-backdrop" onClick={onClose}>
      <div className="gif-picker" onClick={(e) => e.stopPropagation()}>
        <div className="gif-picker-header">
          <input
            className="gif-picker-search"
            placeholder="Search GIFs..."
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            autoFocus
          />
          <button className="gif-picker-close" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="gif-picker-grid">
          {loading && (
            <div className="gif-picker-loading">
              <span className="spinner-lg" />
            </div>
          )}
          {!loading && displayGifs.length === 0 && (
            <div className="gif-picker-empty">
              {query.trim() ? 'No GIFs found' : 'Loading trending...'}
            </div>
          )}
          {displayGifs.slice(0, 20).map((gif) => (
            <button
              key={gif.id}
              className="gif-picker-item"
              onClick={() => onSelect(gif.images.fixed_height.url)}
            >
              <img
                src={gif.images.fixed_width.url}
                alt={gif.title || 'GIF'}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
