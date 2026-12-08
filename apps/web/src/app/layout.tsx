import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { readTheme } from '@/design-system/theme';
import { ThemeProvider } from '@/features/identity/theme-provider';

import './globals.css';
import '@/styles/design-tokens.css';
import '@/components/basics.css';
import '@/components/composites.css';

export const metadata: Metadata = {
  title: 'Validação técnica | Plataforma QA',
  description: 'Verificação da comunicação entre a Plataforma QA e sua API.',
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const theme = readTheme((await cookies()).get('qa_theme')?.value);
  return (
    <html lang="pt-BR" data-qa-theme={theme}>
      <body>
        <ThemeProvider initial={theme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
