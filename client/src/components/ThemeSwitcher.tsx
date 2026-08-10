import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme, THEMES, type ThemeId, type Theme } from '../context/ThemeContext';

export default function ThemeSwitcher() {
  const { themeId, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  const themeEntries = Object.entries(THEMES) as [ThemeId, Theme][];

  const getThemeDesc = (id: ThemeId) => {
    switch (id) {
      case 'light': return t('theme.descLight');
      case 'nord': return t('theme.descNord');
      case 'dracula': return t('theme.descDracula');
      default: return t('theme.descTokyoNight');
    }
  };

  return (
    <div className="theme-switcher">
      <button
        className="theme-switcher-trigger"
        onClick={() => setOpen(!open)}
        title={t('theme.changeTheme')}
      >
        <span className="theme-trigger-icon">{THEMES[themeId].label}</span>
        <span className="theme-trigger-name">{THEMES[themeId].name}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <>
          <div className="dropdown-backdrop" onClick={() => setOpen(false)} />
          <div className="theme-menu">
            <div className="theme-menu-header">{t('theme.title')}</div>
            {themeEntries.map(([id, theme]) => (
              <button
                key={id}
                className={`theme-option ${id === themeId ? 'theme-option-active' : ''}`}
                onClick={() => { setTheme(id); setOpen(false); }}
              >
                <div className="theme-option-preview" style={{ '--preview-bg': theme.colors.bg, '--preview-surface': theme.colors.surface, '--preview-border': theme.colors.border, '--preview-primary': theme.colors.primary, '--preview-text': theme.colors.text } as React.CSSProperties}>
                  <div className="theme-preview-bar" />
                  <div className="theme-preview-content">
                    <div className="theme-preview-line primary" />
                    <div className="theme-preview-line" />
                    <div className="theme-preview-line short" />
                  </div>
                </div>
                <div className="theme-option-info">
                  <span className="theme-option-name">{theme.label} {theme.name}</span>
                  <span className="theme-option-desc">{getThemeDesc(id)}</span>
                </div>
                {id === themeId && (
                  <svg className="theme-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
