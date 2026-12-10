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
export const PRACTICES: Record<PracticeKey, { icon: string; pavilion: number; done: number; total: number; next?: string }> = {
  male: { icon: "pes", pavilion: 12, done: 60, total: 120 },
  kone: { icon: "kon", pavilion: 5, done: 30, total: 90 },
  prezuvavce: { icon: "krava", pavilion: 7, done: 60, total: 90 },
  osipane: { icon: "prasa", pavilion: 3, done: 15, total: 60, next: "2027-01-11" },
  vtaky: { icon: "vtak", pavilion: 9, done: 60, total: 60 },
};
export const isPracticeKey = (k: unknown): k is PracticeKey => typeof k === "string" && k in PRACTICES;

export const CLINICAL_DONE = 225;
export const CLINICAL_TOTAL = 420;

export type Week = { start: string; doctor: string; signed: string; days: string[] };
export const LOGBOOK: Partial<Record<PracticeKey, Week[]>> = {
  prezuvavce: [
    { start: "2026-10-26", doctor: "MVDr. Novák", signed: "2026-10-30", days: ["log.amb_dojnice", "log.odber_krvi", "log.sono_gravidita", "log.paznechty", "log.vakcinacia"] },
    { start: "2026-11-02", doctor: "MVDr. Novák", signed: "2026-11-06", days: ["log.amb_vysetrenie", "log.chir_slez", "log.porod", "log.terapia_paznechte", "log.stado"] },
  ],
  kone: [
    { start: "2026-10-12", doctor: "MVDr. Horváthová", signed: "2026-10-16", days: ["log.kon_kulhavost", "log.kon_zuby", "log.kon_koliky", "log.kon_kopyta", "log.kon_rtg"] },
  ],
  vtaky: [
    { start: "2026-03-09", doctor: "MVDr. Kováč", signed: "2026-03-13", days: ["log.vt_papagaj", "log.vt_plazy", "log.vt_hydina", "log.vt_kralik", "log.vt_odber"] },
    { start: "2026-03-16", doctor: "MVDr. Kováč", signed: "2026-03-20", days: ["log.vt_endoskopia", "log.vt_korytnacka", "log.vt_dravce", "log.vt_fretka", "log.vt_vakcinacia"] },
  ],
};

export const EXTERNAL = [
  { key: "svpu", year: 3, hours: 80 },
  { key: "rvps", year: 4, hours: 80 },
  { key: "potraviny", year: 4, hours: 40 },
  { key: "sukromny", year: 5, hours: 80 },
] as const;

export const HOLIDAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2027-01-01", "2027-01-06"];
export const EXAMS = ["2026-12-21"];
