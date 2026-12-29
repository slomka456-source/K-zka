// Poczta: zaszyfrowane listy ze zdjęciami. Leżą na gałęzi „poczta” w publicznym repozytorium, a otworzy je tylko gra, która zna kod skrzynki.
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

const REPO = 'slomka456-source/K-zka', GAL = 'poczta', RAW = `https://raw.githubusercontent.com/${REPO}/${GAL}/`, API = `https://api.github.com/repos/${REPO}/contents/`;
export const NOWY_TOKEN = 'https://github.com/settings/personal-access-tokens/new?name=Listonosz&description=Listy+w+Kozkowie&target_name=slomka456-source&expires_in=365&contents=write';
const te = new TextEncoder(), td = new TextDecoder(), losowe = n => crypto.getRandomValues(new Uint8Array(n));
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 znaki, bez mylących się I, O, 0, 1
export const nowyKod = () => ladnyKod([...losowe(16)].map(b => ABC[b & 31]).join(''));
export const czystyKod = k => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const ladnyKod = k => czystyKod(k).replace(/(.{4})(?=.)/g, '$1-');
export const dobryKod = k => { k = czystyKod(k); return k.length === 16 && [...k].every(c => ABC.includes(c)); };
const klucze = new Map(); const klucz = kod => { const k = czystyKod(kod); if (!klucze.has(k)) klucze.set(k, pbkdf2(sha256, te.encode(k), te.encode('kozkowo-poczta-1'), { c: 20000, dkLen: 32 })); return klucze.get(k); };
export function zaszyfruj(kod, id, o) { const n = losowe(24), c = xchacha20poly1305(klucz(kod), n, te.encode(id)).encrypt(te.encode(JSON.stringify(o))), r = new Uint8Array(24 + c.length); r.set(n); r.set(c, 24); return r; }
export function odszyfruj(kod, id, b) { return JSON.parse(td.decode(xchacha20poly1305(klucz(kod), b.subarray(0, 24), te.encode(id)).decrypt(b.subarray(24)))); }
const naB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };

/* ---------- listy w pamięci telefonu ---------- */
let baza = null; const ram = new Map();
const db = () => baza ||= new Promise((ok, no) => { const r = indexedDB.open('kozka-poczta', 1); r.onupgradeneeded = () => r.result.createObjectStore('l'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const zapisz = async (id, o) => { ram.set(id, o); try { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('l', 'readwrite'); t.objectStore('l').put(o, id); t.oncomplete = ok; t.onerror = no; }); } catch { } };
const zPamieci = async id => { if (ram.has(id)) return ram.get(id); try { const d = await db(), o = await new Promise((ok, no) => { const q = d.transaction('l').objectStore('l').get(id); q.onsuccess = () => ok(q.result); q.onerror = no; }); if (o) ram.set(id, o); return o; } catch { } };
const poprawny = o => o && typeof o.t === 'string' && { t: o.t.slice(0, 4000), p: String(o.p || '').slice(0, 40), d: +o.d || Date.now(), s: Math.min(200, Math.max(0, o.s | 0)), f: (Array.isArray(o.f) ? o.f : []).filter(q => typeof q === 'string' && /^[A-Za-z0-9+/=]+$/.test(q)).slice(0, 3) };
// API pokazuje nowy list od razu, raw dopiero po kilku minutach. Bez klucza API pozwala na 60 pytań na godzinę z jednego łącza, więc odstęp liczymy z tego, ile zostało; w razie odmowy zostaje raw.
let odstep = 60; export const zaIle = () => odstep; const obce = new Set();
async function czytaj(sc) {
  try {
    const t = nad().on && nad().tok, r = await fetch(`${API}${sc}?ref=${GAL}&t=${Date.now()}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json', ...(t ? { Authorization: 'Bearer ' + t } : {}) } });
    const z = r.headers.get('x-ratelimit-remaining'), k = r.headers.get('x-ratelimit-reset');
    if (z !== null && k !== null) odstep = Math.min(120, Math.max(20, (+k - Date.now() / 1000) / Math.max(1, +z - 5))) || 60;
    if (r.ok) return r;
  } catch { }
  return fetch(`${RAW}${sc}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
}
const zSieci = async (kod, id) => { const r = await czytaj(`l/${id}.bin`); if (!r.ok) throw r.status; const b = new Uint8Array(await r.arrayBuffer()); let o = null; try { o = poprawny(odszyfruj(kod, id, b)); } catch { } if (!o) { obce.add(kod + id); throw 0; } await zapisz(id, o); return o; };
export const list = async (kod, id) => await zPamieci(id) || (kod ? zSieci(kod, id) : null);
const ID = /^[a-z0-9]{6,24}$/;
// zwraca nowe listy, których gra jeszcze nie zna; cudze (inny kod) pomija
export async function sprawdz(kod, znane) { const r = await czytaj('lista.json'); if (!r.ok) throw r.status; const n = []; for (const id of (await r.json()).l || []) if (ID.test(id) && !znane.has(id) && !obce.has(kod + id)) try { const o = await zSieci(kod, id); n.push({ id, p: o.p, d: o.d }); } catch { } return n; }

/* ---------- nadawca ---------- */
export const nad = () => { try { return JSON.parse(localStorage.getItem('kozka-listonosz')) || {}; } catch { return {}; } };
export const nadZapisz = o => { try { localStorage.setItem('kozka-listonosz', JSON.stringify({ ...nad(), ...o })); } catch { } };
async function gh(sciezka, m = 'GET', body) { let r; try { r = await fetch(API + sciezka + (m === 'GET' ? `?ref=${GAL}&t=${Date.now()}` : ''), { method: m, cache: 'no-store', headers: { Authorization: 'Bearer ' + nad().tok, Accept: 'application/vnd.github+json' }, body: body && JSON.stringify({ branch: GAL, ...body }) }); } catch { throw Error('Brak internetu. Spróbuj jeszcze raz.'); } if (r.ok) return r.json(); const e = Error(r.status === 401 ? 'GitHub nie przyjął klucza. Mógł wygasnąć albo wkleił się niecały.' : r.status === 403 || r.status === 404 ? 'Klucz nie ma prawa zapisu. Musi mieć wybrane repozytorium K-zka i uprawnienie Contents: Read and write.' : `GitHub odpowiedział błędem ${r.status}. Spróbuj za chwilę.`); e.kod = r.status; throw e; }
const spis = async () => { const r = await gh('lista.json'), o = JSON.parse(atob(r.content.replace(/\s/g, ''))); return { sha: r.sha, l: Array.isArray(o.l) ? o.l : [] }; };
export const sprawdzKlucz = spis;
async function zmienSpis(f) { for (let i = 0; ; i++) { const s = await spis(); try { return await gh('lista.json', 'PUT', { message: 'Poczta', sha: s.sha, content: btoa(JSON.stringify({ l: f(s.l) })) }); } catch (e) { if (e.kod !== 409 || i > 2) throw e; await new Promise(r => setTimeout(r, 800)); } } }
export async function wyslij(kod, o) { const id = Date.now().toString(36) + [...losowe(6)].map(b => (b % 36).toString(36)).join(''); await gh(`l/${id}.bin`, 'PUT', { message: 'Poczta', content: naB64(zaszyfruj(kod, id, o)) }); await zmienSpis(l => [...l, id]); await zapisz(id, poprawny(o)); return id; }
export async function wyslane(kod) { const { l } = await spis(), w = []; for (const id of l.filter(i => ID.test(i)).slice(-30).reverse()) try { w.push({ id, o: await list(kod, id) }); } catch { } return w; }
export async function cofnij(id) { await zmienSpis(l => l.filter(q => q !== id)); try { const r = await gh(`l/${id}.bin`); await gh(`l/${id}.bin`, 'DELETE', { message: 'Poczta', sha: r.sha }); } catch { } }
// zmniejsza zdjęcie i usuwa z niego dane o miejscu i telefonie
export async function zdjecie(plik) { const u = URL.createObjectURL(plik); try { const im = new Image(); im.src = u; await im.decode(); for (const [M, q] of [[1400, .82], [1200, .72], [900, .65]]) { const k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k | 0); c.height = Math.max(1, im.naturalHeight * k | 0); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q).split(',')[1]; if (d.length < 700000 || M === 900) return d; } } finally { URL.revokeObjectURL(u); } }

/* ---------- listy od okolicy ---------- */
export const OKOLICA = [
  { id: 'kazik', p: 'Pan Kazik, listonosz', s: 10, t: 'Dzień dobry!\n\nOd dziś roznoszę pocztę także w Kózkowie. Skrzynka stoi przy furtce.\n\nJak zobaczę, że ktoś do Ciebie napisał, przyniosę od razu. {k} ma mądre oczy, na pewno pomoże odbierać listy.\n\nDo zobaczenia na drodze!' },
  { id: 'zuzia', p: 'Zuzia', s: 8, t: 'Cześć!\n\nTo mój pierwszy prawdziwy list. Kakao trochę nadgryzł róg, przepraszam.\n\n{k} ma najładniejsze uszy na całej łące. Naprawdę!\n\nPS Króliki też pozdrawiają. Biszkopt najbardziej.' },
  { id: 'halinka', p: 'Pani Halinka', s: 10, t: 'Dzień dobry zza płotu!\n\nZaparzyłam herbatę z dzikiej róży i pomyślałam o Tobie. Bezik znowu zasnął na stojąco, a Węgielek udaje, że pilnuje.\n\nZajrzyj, kiedy będziesz miała chwilę.' },
  { id: 'antoni', p: 'Pan Antoni', s: 12, t: 'Dzień dobry,\n\nczterdzieści lat hoduję kozy i mówię to rzadko: Twoje stado jest naprawdę zadbane.\n\n{k} zasługuje na drapanie za uchem. Tylko nie za długo, bo się rozpuści.' },
  { id: 'staszek', p: 'Pan Staszek', s: 10, t: 'Hej!\n\nPączek uciekł wczoraj do kałuży i wrócił zadowolony jak nigdy. Może {k} też lubi wskoczyć w kałużę? Po deszczu warto spróbować.\n\nŚwinki przesyłają chrum.' },
  { id: 'kazik2', p: 'Pan Kazik, listonosz', s: 12, t: 'Dzień dobry,\n\ntym razem piszę od siebie. Przy Twojej furtce zawsze zwalniam, bo tu jest jakoś weselej.\n\nDziękuję, że {k} zawsze mnie wita!' },
];
