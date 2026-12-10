/**
 * Statické dáta scenára podľa prototypu vo Figme („Prototyp – UVLF 2.0“).
 * Scenár je zafixovaný na „dnes“ = DEMO_TODAY, aby texty v teste dávali zmysel.
 */

export const DEMO_TODAY = "2026-11-09";
export const CONFIRM_DEADLINE = "2026-11-20";
export const SWAP_REPLY_DEADLINE = "2026-11-13";
export const HOME_TERM: TermKey = "dec14";

export type TermKey = "nov30" | "dec07" | "dec14" | "jan11";
export type Term = { key: TermKey; start: string; end: string; group: string; collision: boolean };

export const TERMS: Record<TermKey, Omit<Term, "key">> = {
  nov30: { start: "2026-11-30", end: "2026-12-04", group: "6A", collision: false },
  dec07: { start: "2026-12-07", end: "2026-12-11", group: "6C", collision: false },
  dec14: { start: "2026-12-14", end: "2026-12-18", group: "6B", collision: false },
  jan11: { start: "2027-01-11", end: "2027-01-15", group: "6D", collision: true },
};

export const isTermKey = (k: unknown): k is TermKey => typeof k === "string" && k in TERMS;
export const term = (key: TermKey): Term => ({ key, ...TERMS[key] });

export type PracticeKey = "male" | "kone" | "prezuvavce" | "osipane" | "vtaky";

/** Požadovaný počet hodín klinickej praxe na kliniku (spolu 420 h). */
const REQUIRED: Record<PracticeKey, number> = { vtaky: 60, male: 120, kone: 90, prezuvavce: 90, osipane: 60 };
const META: Record<PracticeKey, { icon: string; pavilion: number; doctor: string }> = {
  male: { icon: "pes", pavilion: 12, doctor: "MVDr. Šimková" },
  kone: { icon: "kon", pavilion: 5, doctor: "MVDr. Horváthová" },
  prezuvavce: { icon: "krava", pavilion: 7, doctor: "MVDr. Novák" },
  osipane: { icon: "prasa", pavilion: 3, doctor: "MVDr. Baran" },
  vtaky: { icon: "vtak", pavilion: 9, doctor: "MVDr. Kováč" },
};

/** Jeden blok praxe = 1 týždeň, po – pi, 7:30 – 13:30 = 5 × 6 h = 30 h. */
export const HOURS_PER_DAY = 6;
export const HOURS_PER_BLOCK = 5 * HOURS_PER_DAY;

/**
 * Bloky klinickej praxe – JEDINÝ zdroj všetkých čísel v appke (profil, domov, termíny, záznamník, PDF).
 * year = ročník (akademický rok: 5. = 2025/26, 6. = 2026/27). done = odpracované a podpísané.
 * Blok s term = true je termín Malých zvierat, ktorý sa zapisuje / vymieňa v appke (jeho dátum je v stave testera).
 */
export type Block = { prax: PracticeKey; start: string; year: 5 | 6; done: boolean; term?: boolean; days?: string[] };
export const BLOCKS: Block[] = [
  // 5. ročník · ZS 2025/26
  { prax: "male", start: "2025-11-17", year: 5, done: true, days: ["log.ml_vakcinacia", "log.ml_macka", "log.ml_kastracia", "log.ml_derma", "log.ml_rtg"] },
  // 5. ročník · LS 2025/26
  { prax: "vtaky", start: "2026-03-09", year: 5, done: true, days: ["log.vt_papagaj", "log.vt_plazy", "log.vt_hydina", "log.vt_kralik", "log.vt_odber"] },
  { prax: "vtaky", start: "2026-03-16", year: 5, done: true, days: ["log.vt_endoskopia", "log.vt_korytnacka", "log.vt_dravce", "log.vt_fretka", "log.vt_vakcinacia"] },
  { prax: "male", start: "2026-04-13", year: 5, done: true, days: ["log.ml_otitida", "log.ml_anestezia", "log.ml_zuby", "log.ml_ortopedia", "log.ml_sono"] },
  { prax: "osipane", start: "2026-05-11", year: 5, done: true, days: ["log.os_prasnice", "log.os_odber", "log.os_porod", "log.os_vakcinacia", "log.os_biobezpecnost"] },
  // 6. ročník · ZS 2026/27 – odpracované
  { prax: "kone", start: "2026-10-12", year: 6, done: true, days: ["log.kon_kulhavost", "log.kon_zuby", "log.kon_koliky", "log.kon_kopyta", "log.kon_rtg"] },
  { prax: "prezuvavce", start: "2026-10-26", year: 6, done: true, days: ["log.amb_dojnice", "log.odber_krvi", "log.sono_gravidita", "log.paznechty", "log.vakcinacia"] },
  { prax: "prezuvavce", start: "2026-11-02", year: 6, done: true, days: ["log.amb_vysetrenie", "log.chir_slez", "log.porod", "log.terapia_paznechte", "log.stado"] },
  // 6. ročník – naplánované
  { prax: "male", start: "2026-12-14", year: 6, done: false, term: true },
  { prax: "osipane", start: "2027-01-11", year: 6, done: false },
  { prax: "kone", start: "2027-02-08", year: 6, done: false },
  { prax: "prezuvavce", start: "2027-03-01", year: 6, done: false },
  { prax: "kone", start: "2027-04-12", year: 6, done: false },
  { prax: "male", start: "2027-04-19", year: 6, done: false },
];

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const doneOf = (k: PracticeKey) => BLOCKS.filter((b) => b.prax === k && b.done).length * HOURS_PER_BLOCK;
/** najbližší naplánovaný blok (mimo zapisovaného termínu Malých zvierat) */
const nextOf = (k: PracticeKey) => BLOCKS.find((b) => b.prax === k && !b.done && !b.term && b.start > DEMO_TODAY)?.start;

export const PRACTICES: Record<PracticeKey, { icon: string; pavilion: number; doctor: string; done: number; total: number; next?: string }> =
  Object.fromEntries(
    (Object.keys(REQUIRED) as PracticeKey[]).map((k) => [k, { ...META[k], done: doneOf(k), total: REQUIRED[k], next: nextOf(k) }]),
  ) as Record<PracticeKey, { icon: string; pavilion: number; doctor: string; done: number; total: number; next?: string }>;

export const isPracticeKey = (k: unknown): k is PracticeKey => typeof k === "string" && k in PRACTICES;

export const CLINICAL_DONE = sum(Object.values(PRACTICES).map((p) => p.done)); // 240
export const CLINICAL_TOTAL = sum(Object.values(REQUIRED)); // 420
export const CLINICS_FINISHED = Object.values(PRACTICES).filter((p) => p.done >= p.total).length; // 1 (vtáky)

/** Hodiny v ročníku: odpracované + celkový plán (odpracované + naplánované bloky). */
export function yearHours(year: 5 | 6) {
  const bl = BLOCKS.filter((b) => b.year === year);
  return { done: bl.filter((b) => b.done).length * HOURS_PER_BLOCK, plan: bl.length * HOURS_PER_BLOCK };
}

export type Week = { start: string; doctor: string; signed: string; days: string[]; year: 5 | 6 };
/** Záznamník = podpísané týždne (podpis v piatok daného týždňa). */
export const LOGBOOK: Partial<Record<PracticeKey, Week[]>> = {};
for (const b of BLOCKS) {
  if (!b.done || !b.days) continue;
  const signed = new Date(Date.parse(b.start + "T00:00:00Z") + 4 * 86400000).toISOString().slice(0, 10);
  (LOGBOOK[b.prax] ??= []).push({ start: b.start, doctor: META[b.prax].doctor, signed, days: b.days, year: b.year });
}

export const EXTERNAL = [
  { key: "svpu", year: 3, hours: 80 },
  { key: "rvps", year: 4, hours: 80 },
  { key: "potraviny", year: 4, hours: 40 },
  { key: "sukromny", year: 5, hours: 80 },
] as const;

export const HOLIDAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2027-01-01", "2027-01-06"];
export const EXAMS = ["2026-12-21"];
