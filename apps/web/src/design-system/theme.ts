export const themeCookie = 'qa_ds_theme';

export const themes = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
] as const;

export type Theme = (typeof themes)[number]['value'];

export function readTheme(value: string | undefined): Theme {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function persistTheme(value: Theme, target: Pick<Document, 'cookie'>) {
  target.cookie = `${themeCookie}=${value}; Path=/design-system; Max-Age=31536000; SameSite=Lax`;
}
