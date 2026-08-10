import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

export type ThemeId = 'nord' | 'dracula' | 'tokyo-night' | 'light';

export interface Theme {
  id: ThemeId;
  name: string;
  label: string;
  colors: {
    bg: string;
    surface: string;
    surfaceHover: string;
    surfaceRaised: string;
    border: string;
    borderLight: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primaryHover: string;
    primaryLight: string;
    danger: string;
    success: string;
    warning: string;
  };
}

export const THEMES: Record<ThemeId, Theme> = {
  'nord': {
    id: 'nord',
    name: 'Nord',
    label: '❄️',
    colors: {
      bg: '#2e3440',
      surface: '#3b4252',
      surfaceHover: '#434c5e',
      surfaceRaised: '#4c566a',
      border: '#4c566a',
      borderLight: '#616e88',
      text: '#eceff4',
      textSecondary: '#d8dee9',
      textMuted: '#81a1c1',
      primary: '#88c0d0',
      primaryHover: '#8fbcbb',
      primaryLight: 'rgba(136, 192, 208, 0.12)',
      danger: '#bf616a',
      success: '#a3be8c',
      warning: '#ebcb8b',
    },
  },
  'dracula': {
    id: 'dracula',
    name: 'Dracula',
    label: '🧛',
    colors: {
      bg: '#282a36',
      surface: '#343746',
      surfaceHover: '#3d3f52',
      surfaceRaised: '#44475a',
      border: '#44475a',
      borderLight: '#565a7a',
      text: '#f8f8f2',
      textSecondary: '#e6e6dc',
      textMuted: '#6272a4',
      primary: '#bd93f9',
      primaryHover: '#ff79c6',
      primaryLight: 'rgba(189, 147, 249, 0.12)',
      danger: '#ff5555',
      success: '#50fa7b',
      warning: '#f1fa8c',
    },
  },
  'tokyo-night': {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    label: '🌃',
    colors: {
      bg: '#0f1117',
      surface: '#1a1b26',
      surfaceHover: '#222436',
      surfaceRaised: '#24283b',
      border: '#2a2e3e',
      borderLight: '#353b4f',
      text: '#c0caf5',
      textSecondary: '#a9b1d6',
      textMuted: '#565f89',
      primary: '#7aa2f7',
      primaryHover: '#89b4fa',
      primaryLight: 'rgba(122, 162, 247, 0.12)',
      danger: '#f7768e',
      success: '#9ece6a',
      warning: '#e0af68',
    },
  },
  'light': {
    id: 'light',
    name: 'Light',
    label: '☀️',
    colors: {
      bg: '#f8f9fa',
      surface: '#ffffff',
      surfaceHover: '#f0f1f3',
      surfaceRaised: '#e9ecef',
      border: '#dee2e6',
      borderLight: '#ced4da',
      text: '#212529',
      textSecondary: '#495057',
      textMuted: '#6c757d',
      primary: '#6366f1',
      primaryHover: '#5558e6',
      primaryLight: 'rgba(99, 102, 241, 0.08)',
      danger: '#ef4444',
      success: '#22c55e',
      warning: '#f59e0b',
    },
  },
};

interface ThemeContextType {
  theme: Theme;
  themeId: ThemeId;
  setTheme: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'flowchat_theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored in THEMES) return stored as ThemeId;
    return 'tokyo-night';
  });

  // Apply theme CSS variables to document
  useEffect(() => {
    const t = THEMES[themeId];
    const root = document.documentElement;

    root.style.setProperty('--bg', t.colors.bg);
    root.style.setProperty('--surface', t.colors.surface);
    root.style.setProperty('--surface-hover', t.colors.surfaceHover);
    root.style.setProperty('--surface-raised', t.colors.surfaceRaised);
    root.style.setProperty('--border', t.colors.border);
    root.style.setProperty('--border-light', t.colors.borderLight);
    root.style.setProperty('--text', t.colors.text);
    root.style.setProperty('--text-secondary', t.colors.textSecondary);
    root.style.setProperty('--text-muted', t.colors.textMuted);
    root.style.setProperty('--primary', t.colors.primary);
    root.style.setProperty('--primary-hover', t.colors.primaryHover);
    root.style.setProperty('--primary-light', t.colors.primaryLight);
    root.style.setProperty('--danger', t.colors.danger);
    root.style.setProperty('--success', t.colors.success);
    root.style.setProperty('--warning', t.colors.warning);

    // Also set body bg and text color directly
    document.body.style.backgroundColor = t.colors.bg;
    document.body.style.color = t.colors.text;

    // Add a transition class temporarily for smooth theme switching
    root.classList.add('theme-transitioning');
    const timeout = setTimeout(() => root.classList.remove('theme-transitioning'), 400);

    localStorage.setItem(STORAGE_KEY, themeId);

    return () => clearTimeout(timeout);
  }, [themeId]);

  const setTheme = useCallback((id: ThemeId) => {
    setThemeId(id);
  }, []);

  const theme = THEMES[themeId];

  return (
    <ThemeContext.Provider value={{ theme, themeId, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
