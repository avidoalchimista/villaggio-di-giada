// Le scelte per provare (ora, stagione, aspetto): dall'indirizzo (?stagione=estate) o, nella copia di prova, dal suo tastino.
const PROVA = import.meta.env.MODE === 'anteprima', CHIAVE = 'villaggio-anteprima';
function salvate(): Record<string, string> {
  try { const s = sessionStorage.getItem(CHIAVE); if (s) return JSON.parse(s); } catch { /* si prova dal nome della finestra */ }
  try { if (window.name.startsWith(CHIAVE)) return JSON.parse(window.name.slice(CHIAVE.length)); } catch { /* niente */ }
  return {};
}
export function scelta(k: string): string | null {
  try { const v = new URLSearchParams(location.search).get(k); if (v !== null) return v; } catch { return null; }
  return PROVA ? (salvate()[k] ?? null) : null;
}
export function scegli(k: string, v: string) {
  const s = JSON.stringify({ ...salvate(), [k]: v });
  try { sessionStorage.setItem(CHIAVE, s); } catch { /* resta il nome della finestra */ }
  try { window.name = CHIAVE + s; } catch { /* pazienza */ }
}
