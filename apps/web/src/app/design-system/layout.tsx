import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '@/styles/design-tokens.css';
import '@/components/basics.css';
import '@/components/composites.css';
import '@/design-system/catalog.css';

export const metadata: Metadata = {
  title: 'Design System | Plataforma QA',
  description: 'Catálogo local de componentes da Plataforma QA.',
  robots: { index: false, follow: false },
};

export default function DesignSystemLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
