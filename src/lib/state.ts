/**
 * Celý stav appky beží v prehliadači (GitHub Pages = statický hosting).
 * Stav testera aj log sa ukladajú do localStorage telefónu.
 */
import { HOME_TERM, TERMS, type TermKey } from "./data";

export type Swap = {
  id: number;
  direction: "sent" | "received";
  term_key: TermKey; // termín druhej strany
  status: "pending" | "accepted" | "rejected" | "cancelled";
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null; // tester | spoluziak | system
};

export type Ev = { session: string; tester: string; ts: string; type: string; name: string; path: string; meta?: string };

export type State = {
  session: string; // ID relácie testu (nové pri každom prihlásení)
  tester: string; // „Tester 03“
  loggedIn: boolean;
  term_key: TermKey;
  confirmed_at: string | null;
  offer_published_at: string | null;
  swaps: Swap[];
  next_swap: number;
};

const STATE_KEY = "zp_state_v1";
const LOG_KEY = "zp_log_v1";
const SEQ_KEY = "zp_seq_v1";
const LANG_KEY = "zp_lang";

export function now(): string {
  return new Date().toLocaleString("sv-SE", { timeZone: "Europe/Bratislava" });
}
export function nowMs(): string {
  return now().replace(" ", "T") + "." + String(new Date().getMilliseconds()).padStart(3, "0");
}

export function seed(s: State): State {
  return {
    ...s,
    term_key: HOME_TERM,
    confirmed_at: null,
    offer_published_at: null,
    // Skupina 6D chce tvoj termín (prijatá žiadosť z prototypu)
    swaps: [{ id: 1, direction: "received", term_key: "jan11", status: "pending", created_at: now(), resolved_at: null, resolved_by: null }],
    next_swap: 2,
  };
}

export const emptyState = (): State =>
  seed({ session: "", tester: "", loggedIn: false, term_key: HOME_TERM, confirmed_at: null, offer_published_at: null, swaps: [], next_swap: 1 });

const ls = () => (typeof window === "undefined" ? null : window.localStorage);

function read<T>(key: string, fallback: T): T {
  try {
    const v = ls()?.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown) {
  try {
    ls()?.setItem(key, JSON.stringify(v));
  } catch {
    /* plné úložisko / súkromný režim – appka beží ďalej bez uloženia */
  }
}

export const loadState = () => read<State>(STATE_KEY, emptyState());
export const saveState = (s: State) => write(STATE_KEY, s);
export const loadLog = () => read<Ev[]>(LOG_KEY, []);
export const saveLog = (l: Ev[]) => write(LOG_KEY, l.slice(-5000));
export const loadLang = (): "sk" | "en" | null => {
  const v = ls()?.getItem(LANG_KEY);
  return v === "sk" || v === "en" ? v : null;
};
export const saveLang = (l: string) => ls()?.setItem(LANG_KEY, l);

/** Nový testovač na tomto zariadení: Tester 01, 02… */
export function newSession(): State {
  const seq = read<number>(SEQ_KEY, 0) + 1;
  write(SEQ_KEY, seq);
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return { ...seed(emptyState()), loggedIn: true, tester: `Tester ${String(seq).padStart(2, "0")}`, session: `${rnd}-${Date.now().toString(36)}` };
}

/* ---------- výmeny ---------- */

export const swapOffers = (s: State): TermKey[] => (Object.keys(TERMS) as TermKey[]).filter((k) => k !== s.term_key);
export const pendingSent = (s: State) => s.swaps.find((x) => x.direction === "sent" && x.status === "pending");
export const swapsOf = (s: State, d: Swap["direction"]) => s.swaps.filter((x) => x.direction === d).sort((a, b) => b.id - a.id);

export function withSentSwap(s: State, key: TermKey): [State, number] {
  const swaps = s.swaps.map((x) => (x.direction === "sent" && x.status === "pending" ? { ...x, status: "cancelled" as const, resolved_at: now(), resolved_by: "tester" } : x));
  const id = s.next_swap;
  swaps.push({ id, direction: "sent", term_key: key, status: "pending", created_at: nowMs(), resolved_at: null, resolved_by: null });
  return [{ ...s, swaps, next_swap: id + 1 }, id];
}

/** Dokončí výmenu: zmení sa termín (berie sa ako potvrdený), ostatné čakajúce žiadosti sa zrušia. */
export function withAppliedSwap(s: State, id: number, by: string): State {
  const target = s.swaps.find((x) => x.id === id);
  if (!target) return s;
  const swaps = s.swaps.map((x) =>
    x.id === id
      ? { ...x, status: "accepted" as const, resolved_at: now(), resolved_by: by }
      : x.status === "pending"
        ? { ...x, status: "cancelled" as const, resolved_at: now(), resolved_by: "system" }
        : x,
  );
  return { ...s, swaps, term_key: target.term_key, confirmed_at: now() };
}

export function withResolvedSwap(s: State, id: number, status: "rejected" | "cancelled", by: string): State {
  return { ...s, swaps: s.swaps.map((x) => (x.id === id ? { ...x, status, resolved_at: now(), resolved_by: by } : x)) };
}

/* ---------- export logu ---------- */

export function logToCsv(log: Ev[]): string {
  const cols = ["tester", "session", "ts", "delta_s", "type", "name", "path", "meta"] as const;
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[";\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lines = [cols.join(";")];
  let prev: Ev | null = null;
  for (const e of log) {
    const delta = prev && prev.session === e.session ? ((new Date(e.ts).getTime() - new Date(prev.ts).getTime()) / 1000).toFixed(1).replace(".", ",") : "";
    prev = e;
    const row: Record<string, unknown> = { ...e, delta_s: delta };
    lines.push(cols.map((c) => esc(row[c])).join(";"));
  }
  return "﻿" + lines.join("\r\n");
}

export function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
