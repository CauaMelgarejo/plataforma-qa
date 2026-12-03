import { CircleAlert, CircleCheck } from 'lucide-react';
import { connection } from 'next/server';

import { isApiAvailable } from '@/lib/api-health';

export default async function Home() {
  await connection();
  const available = await isApiAvailable();
  const StatusIcon = available ? CircleCheck : CircleAlert;

  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2"
        href="#conteudo"
      >
        Ir para o conteúdo
      </a>
      <header className="border-b border-line">
        <div className="mx-auto max-w-5xl px-6 py-5 text-sm font-semibold">
          Plataforma QA
        </div>
      </header>
      <main
        className="mx-auto max-w-5xl px-6 py-12 sm:py-20"
        id="conteudo"
        tabIndex={-1}
      >
        <h1 className="mb-7 text-3xl font-semibold tracking-tight">
          Validação técnica
        </h1>
        <section className="max-w-xl rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-3 text-base font-semibold">
            Comunicação com a API
          </h2>
          <div
            className="flex items-center gap-2 text-sm font-semibold"
            role="status"
          >
            <StatusIcon aria-hidden="true" className="size-5 shrink-0" />
            {available ? 'API disponível' : 'API indisponível'}
          </div>
        </section>
      </main>
    </>
  );
}
