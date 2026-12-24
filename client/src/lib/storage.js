// Some browsers block storage and throw. Then a reload forgets the practice game, and nothing else breaks.
export const recall = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
export const remember = (key) => { try { sessionStorage.setItem(key, '1'); } catch { /* blocked */ } };
export const forget = (key) => { try { sessionStorage.removeItem(key); localStorage.removeItem(key); } catch { /* blocked */ } };
