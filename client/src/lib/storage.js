// Some browsers block storage: even looking at it throws, which would leave the page empty. This gives them
// one that lasts until the page is closed. It must be the first import in main.jsx, because Supabase looks too.
for (const name of ['localStorage', 'sessionStorage']) {
  try {
    window[name].getItem('');
  } catch {
    const kept = new Map();
    const value = { getItem: (key) => kept.get(key) ?? null, setItem: (key, text) => kept.set(key, String(text)), removeItem: (key) => kept.delete(key) };
    Object.defineProperty(window, name, { configurable: true, value });
  }
}
