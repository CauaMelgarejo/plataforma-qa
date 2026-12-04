/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    const headers = [
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Cache-Control', value: 'no-store' },
    ];
    return [
      {
        source:
          '/:path(login|convite|recuperar-senha|redefinir-senha|acesso-negado|sessao-expirada)',
        headers,
      },
      { source: '/conta/:path*', headers },
      { source: '/administracao/:path*', headers },
      { source: '/projetos/:path*', headers },
    ];
  },
};

export default config;
