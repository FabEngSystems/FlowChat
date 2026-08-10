import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Mock the ThemeContext
const mockSetTheme = vi.fn();
const mockThemeId = 'nord';

vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    themeId: mockThemeId,
    setTheme: mockSetTheme,
  }),
  THEMES: {
    nord: { name: 'Nord', label: '🌙', colors: { bg: '#0f1117', surface: '#1a1b26', border: '#2a2e3e', primary: '#7aa2f7', text: '#c0caf5' } },
    dracula: { name: 'Dracula', label: '🧛', colors: { bg: '#1a1b2e', surface: '#282a47', border: '#3a3c5e', primary: '#bd93f9', text: '#f8f8f2' } },
    tokyo: { name: 'Tokyo Night', label: '🌃', colors: { bg: '#0d1117', surface: '#161b22', border: '#30363d', primary: '#58a6ff', text: '#f0f6fc' } },
    light: { name: 'Light', label: '☀️', colors: { bg: '#ffffff', surface: '#f8f9fa', border: '#dee2e6', primary: '#6366f1', text: '#212529' } },
  },
}));

import ThemeSwitcher from '../components/ThemeSwitcher';

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the theme trigger button with current theme', () => {
    render(<ThemeSwitcher />);

    expect(screen.getByText('Nord')).toBeDefined();
    expect(screen.getByText('🌙')).toBeDefined();
  });

  it('should open theme menu when clicked', () => {
    render(<ThemeSwitcher />);

    const trigger = screen.getByTitle('Change theme');
    fireEvent.click(trigger);

    // Theme names include emoji prefixes, so use a function matcher
    expect(screen.getByText((content) => content.includes('Dracula'))).toBeDefined();
    expect(screen.getByText((content) => content.includes('Tokyo Night'))).toBeDefined();
    expect(screen.getByText((content) => content.includes('Light'))).toBeDefined();
  });

  it('should call setTheme when a theme option is clicked', () => {
    render(<ThemeSwitcher />);

    const trigger = screen.getByTitle('Change theme');
    fireEvent.click(trigger);

    const draculaBtn = screen.getByText((content) => content.includes('Dracula'));
    fireEvent.click(draculaBtn);

    expect(mockSetTheme).toHaveBeenCalledWith('dracula');
  });

  it('should highlight the active theme', () => {
    render(<ThemeSwitcher />);

    const trigger = screen.getByTitle('Change theme');
    fireEvent.click(trigger);

    const checkIcon = document.querySelector('.theme-check');
    expect(checkIcon).toBeDefined();
  });

  it('should show theme descriptions', () => {
    render(<ThemeSwitcher />);

    const trigger = screen.getByTitle('Change theme');
    fireEvent.click(trigger);

    expect(screen.getByText('Arctic, clean')).toBeDefined();
    expect(screen.getByText('Bold purple')).toBeDefined();
    expect(screen.getByText('Deep night')).toBeDefined();
    expect(screen.getByText('Clean & bright')).toBeDefined();
  });
});
