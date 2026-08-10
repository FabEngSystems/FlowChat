import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { profileApi } from '../services/api';
import type { User } from '../types';

export default function SearchUsers() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await profileApi.search(query.trim());
        setResults(data);
        setOpen(true);
      } catch { setResults([]); } finally { setSearching(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (user: User) => {
    setOpen(false);
    setQuery('');
    navigate(`/profile/${user.id}`);
  };

  return (
    <div className="search-users">
      <div className="search-users-input-wrapper">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          className="search-users-input"
          placeholder={t('sidebar.findPeople')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
        />
        {searching && <div className="spinner" style={{ width: 14, height: 14 }} />}
      </div>
      {open && results.length > 0 && (
        <>
          <div className="dropdown-backdrop" onClick={() => setOpen(false)} />
          <div className="search-users-results">
            {results.map((user) => (
              <button key={user.id} className="search-users-item" onClick={() => handleSelect(user)}>
                <div className="search-users-avatar">
                  {user.avatar ? <img src={user.avatar} alt="" /> : <span>{(user.name || '?').charAt(0).toUpperCase()}</span>}
                </div>
                <div className="search-users-info">
                  <span className="search-users-name">{user.name}</span>
                  {user.bio && <span className="search-users-bio">{user.bio}</span>}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
