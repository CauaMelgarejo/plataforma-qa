import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '@/styles/design-tokens.css';
import '@/components/basics.css';
import '@/components/composites.css';
import '@/features/identity/identity.css';
import '@/features/projects/projects.css';

export const metadata: Metadata = {
  title: {
    default: 'Identidade e acesso | Plataforma QA',
    template: '%s | Plataforma QA',
  },
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export default function IdentityLayout({ children }: { children: ReactNode }) {
  return children;
}
