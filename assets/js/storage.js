// Small safe-storage wrapper: private mode/quota errors must never stop play.
window.GameVerseStorage = (() => {
  const memory = new Map();
  return {
    getItem(key) { try {return localStorage.getItem(key) ?? memory.get(key) ?? null;} catch {return memory.get(key) ?? null;} },
    setItem(key,value) {memory.set(key,String(value));try {localStorage.setItem(key,String(value));} catch {}},
    removeItem(key) {memory.delete(key);try {localStorage.removeItem(key);} catch {}}
  };
})();
