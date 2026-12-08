'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { themes, type Theme } from '@/design-system/theme';
import { Select } from '@/components/ui/primitives';

const ThemeContext = createContext<{
  theme: Theme;
  changeTheme: (value: Theme) => void;
} | null>(null);

export function ThemeProvider({
  initial,
  children,
}: {
  initial: Theme;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(initial);

  function changeTheme(value: Theme) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `qa_theme=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    document.documentElement.dataset.qaTheme = value;
    setTheme(value);
  }

  return (
    <ThemeContext.Provider value={{ theme, changeTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useIdentityTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('Preferência de tema indisponível.');
  return context;
}

export function ThemeSelector({ id }: { id?: string } = {}) {
  const { theme, changeTheme } = useIdentityTheme();
  return (
    <label className="qa-theme-choice">
      Tema
      <Select
        id={id}
        value={theme}
        onChange={(event) => {
          const next = themes.find(({ value }) => value === event.target.value);
          if (next) changeTheme(next.value);
        }}
      >
        {themes.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
    </label>
  );
}
