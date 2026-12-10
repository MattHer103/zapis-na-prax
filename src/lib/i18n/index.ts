import sk, { type Dict } from "./sk";
import en from "./en";
import { extraEn, extraSk } from "./extra";

export type Lang = "sk" | "en";
export type TKey = keyof Dict;
export type T = (key: TKey | string, vars?: Record<string, string | number>) => string;

const DICTS: Record<Lang, Dict> = { sk, en };

export function getT(lang: Lang): T {
  const dict: Record<string, string> = { ...(lang === "en" ? extraEn : extraSk), ...(DICTS[lang] as Record<string, string>) };
  return (key, vars) => {
    let s = dict[key] ?? (sk as Record<string, string>)[key] ?? (extraSk as Record<string, string>)[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}
