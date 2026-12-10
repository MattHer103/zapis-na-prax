import { DEMO_TODAY } from "./data";
import type { Lang } from "./i18n";

/** Dátumy pracujú s reťazcami YYYY-MM-DD v UTC, aby nezáviseli od časovej zóny servera. */
export const parse = (ymd: string) => new Date(ymd + "T00:00:00Z");
export const ymd = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const dow = (d: Date) => (d.getUTCDay() + 6) % 7; // 0 = pondelok

export const daysUntil = (to: string, from = DEMO_TODAY) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / 86400000);

const SK_M = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];
const SK_MS = ["jan", "feb", "mar", "apr", "máj", "jún", "júl", "aug", "sep", "okt", "nov", "dec"];
const EN_M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SK_D = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
const EN_D = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SK_DL = ["pondelok", "utorok", "streda", "štvrtok", "piatok", "sobota", "nedeľa"];
const EN_DL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function fmt(lang: Lang) {
  const en = lang === "en";
  const monthName = (m: number, short = false) => (en ? (short ? EN_M[m].slice(0, 3) : EN_M[m]) : short ? SK_MS[m] : SK_M[m]);

  /** 14. 12. / 14 Dec */
  const date = (s: string, year = false) => {
    const d = parse(s);
    const y = year ? " " + d.getUTCFullYear() : "";
    return en ? `${d.getUTCDate()} ${monthName(d.getUTCMonth(), true)}${y}` : `${d.getUTCDate()}. ${d.getUTCMonth() + 1}.${y}`;
  };

  /** 14. – 18. 12. / 14–18 Dec */
  const range = (a: string, b: string) => {
    const x = parse(a), y = parse(b);
    const same = x.getUTCMonth() === y.getUTCMonth();
    if (en) return same ? `${x.getUTCDate()}–${y.getUTCDate()} ${monthName(y.getUTCMonth(), true)}` : `${date(a)} – ${date(b)}`;
    return same ? `${x.getUTCDate()}. – ${y.getUTCDate()}. ${y.getUTCMonth() + 1}.` : `${date(a)} – ${date(b)}`;
  };

  /** ["30", "nov – 4. dec"] – veľké číslo a zvyšok pre karty ponúk */
  const rangeSplit = (a: string, b: string): [string, string] => {
    const x = parse(a), y = parse(b);
    const big = String(x.getUTCDate()).padStart(2, "0");
    return en
      ? [big, `${monthName(x.getUTCMonth(), true)} – ${y.getUTCDate()} ${monthName(y.getUTCMonth(), true)}`]
      : [big, `${monthName(x.getUTCMonth(), true)} – ${y.getUTCDate()}. ${monthName(y.getUTCMonth(), true)}`];
  };

  const monthTitle = (d: Date) => {
    const n = monthName(d.getUTCMonth());
    return `${en ? n : n[0].toUpperCase() + n.slice(1)} ${d.getUTCFullYear()}`;
  };

  return {
    date,
    range,
    rangeSplit,
    monthName,
    monthTitle,
    dayShort: (d: Date) => (en ? EN_D : SK_D)[dow(d)],
    dayLong: (d: Date) => (en ? EN_DL : SK_DL)[dow(d)],
    weekdayNames: en ? EN_D : SK_D,
  };
}
