import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { readTheme, themeCookie } from '@/design-system/theme';

export const dynamic = 'force-dynamic';

export default async function DesignSystemPage() {
  if (process.env.NODE_ENV === 'development') {
    const cookieStore = await cookies();
    const { Catalog } = await import('@/design-system/catalog');
    return (
      <Catalog initialTheme={readTheme(cookieStore.get(themeCookie)?.value)} />
    );
  }

  notFound();
}
