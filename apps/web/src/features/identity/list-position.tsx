'use client';

import { useEffect } from 'react';

function positionKey() {
  const params = new URLSearchParams(location.search);
  for (const name of ['s', 'state', 'priority', 'voltar']) {
    if (!params.get(name)) params.delete(name);
  }
  if (params.get('state') === 'ACTIVE') params.delete('state');
  params.sort();
  return 'qa:list-scroll:' + location.pathname + '?' + params.toString();
}

export function rememberListPosition() {
  try {
    sessionStorage.setItem(positionKey(), String(window.scrollY));
  } catch {
    // Browsers can disable session storage.
  }
}

export function RestoreListPosition() {
  useEffect(() => {
    try {
      const key = positionKey();
      const position = sessionStorage.getItem(key);
      if (position === null) return;
      const frame = requestAnimationFrame(() => {
        sessionStorage.removeItem(key);
        window.scrollTo({ top: Number(position), behavior: 'instant' });
      });
      return () => cancelAnimationFrame(frame);
    } catch {
      // Leave the browser's scroll position when storage is unavailable.
    }
  }, []);
  return null;
}
