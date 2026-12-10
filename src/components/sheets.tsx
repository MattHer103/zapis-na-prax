"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BLOCKS, CLINICAL_DONE, CLINICAL_TOTAL, LOGBOOK, PRACTICES, TERMS, yearHours, type PracticeKey, type TermKey } from "@/lib/data";
import { DESTS, isDest, routeMeters, walkMin } from "@/lib/nav";
import { downloadBlob, makePdf, type PdfLine } from "@/lib/pdf";
import { download } from "@/lib/state";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { ActionList, useSheet, type ActionItem } from "./Sheet";
import { L } from "./ui";

/* ---------------- preferencie (localStorage) ---------------- */

const PREF_KEY = "zp_prefs_v1";
export type Prefs = { push: boolean; email: boolean; remind: boolean; swaps: boolean; seen: string[]; bring: string[]; period: string };
const DEF: Prefs = { push: true, email: true, remind: true, swaps: false, seen: [], bring: [], period: "whole" };

export function loadPrefs(): Prefs {
  try {
    return { ...DEF, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") };
  } catch {
    return DEF;
  }
}
export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(p));
  } catch {}
  window.dispatchEvent(new Event("zp-prefs"));
}
export function usePrefs(): [Prefs, (fn: (p: Prefs) => Prefs) => void] {
  const [p, setP] = useState<Prefs>(DEF);
  useEffect(() => {
    setP(loadPrefs());
    const on = () => setP(loadPrefs());
    window.addEventListener("zp-prefs", on);
    return () => window.removeEventListener("zp-prefs", on);
  }, []);
  return [p, (fn) => savePrefs(fn(loadPrefs()))];
}

/* ---------------- upozornenia ---------------- */

export type Notif = { id: string; icon: string; lime: boolean; href?: string; action?: "bring"; title: string; when: string; fresh: boolean };

export function useNotifs(): Notif[] {
  const { state, t, f } = useApp();
  const n: Notif[] = [];
  for (const s of state.swaps.filter((x) => x.direction === "sent")) {
    if (s.status === "accepted") n.push({ id: `vymena_prijata_${s.id}`, icon: "repeat", lime: true, href: `/vymena/ziadost/?id=${s.id}`, title: t("notif.swap_ok", { g: TERMS[s.term_key].group }), when: t("notif.just_now"), fresh: true });
    if (s.status === "rejected") n.push({ id: `vymena_zamietnuta_${s.id}`, icon: "repeat", lime: false, href: `/vymena/ziadost/?id=${s.id}`, title: t("notif.swap_no", { g: TERMS[s.term_key].group }), when: t("notif.just_now"), fresh: true });
  }
  if (state.confirmed_at) n.push({ id: "potvrdene", icon: "check-sm", lime: true, href: "/termin", title: t("notif.confirmed"), when: t("notif.just_now"), fresh: true });
  n.push({ id: "prideleny", icon: "pes", lime: !state.confirmed_at, href: "/termin", title: t("notif.assigned"), when: t("notif.today_at", { t: "8:12" }), fresh: true });
  n.push({ id: "ponuka_6a", icon: "repeat", lime: false, href: "/vymena", title: t("notif.offer", { g: "6A", range: f.range(TERMS.nov30.start, TERMS.nov30.end) }), when: t("yesterday"), fresh: false });
  n.push({ id: "info_klinika", icon: "info", lime: false, action: "bring", title: t("notif.bring"), when: f.date("2026-11-07"), fresh: false });
  return n;
}

/* ---------------- okná ---------------- */

export function useSheets() {
  const sheet = useSheet();
  const router = useRouter();
  const app = useApp();
  const { t, f, term, log, toast } = app;

  const report = () =>
    sheet.open((close) => <ReportPanel close={close} />, { title: t("report.title"), name: "report" });

  const help = (key: "swap" | "terms" | "places" | "calendar") => {
    log("action", "pomoc:" + key);
    sheet.open((close) => (
      <>
        <p className="t-body muted">{t(`help.${key}`)}</p>
        <button type="button" className="btn btn--dark" onClick={close}>{t("done")}</button>
      </>
    ), { title: t("help.title"), name: "help" });
  };

  const share = async () => {
    const text = t("share.text", { range: f.range(term.start, term.end) });
    const url = location.origin + (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/termin/";
    log("action", "zdielat_termin");
    try {
      if (navigator.share) {
        await navigator.share({ title: t("app.name"), text, url });
        toast(t("flash.shared"));
        return;
      }
    } catch {
      return; // používateľ zdieľanie zrušil
    }
    try {
      await navigator.clipboard.writeText(`${text} – ${url}`);
    } catch {}
    toast(t("flash.copied"));
  };

  const ics = () => {
    log("action", "kalendar_ics_stiahnuty", { termin: term.key, z: "menu" });
    const d = term.start.replaceAll("-", "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    download("prax-male-zvierata.ics", [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UVLF//Zapis na prax//SK", "BEGIN:VEVENT",
      `UID:prax-${term.key}-${app.state.session}@zapis-na-prax`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Bratislava:${d}T073000`, `DTEND;TZID=Europe/Bratislava:${d}T140000`, "RRULE:FREQ=DAILY;COUNT=5",
      `SUMMARY:${t("ics.summary")}`, `LOCATION:${t("ics.location").replaceAll(",", "\\,")}`, `DESCRIPTION:${t("ics.description")}`,
      "END:VEVENT", "END:VCALENDAR", "",
    ].join("\r\n"), "text/calendar;charset=utf-8");
  };

  const refresh = () => {
    log("action", "obnovit_udaje");
    toast(t("flash.refreshed"));
  };

  const more = (items: ActionItem[], name: string) =>
    sheet.open((close) => <ActionList items={[...items, { icon: "chat", label: t("more.report"), track: `${name}:nahlasit`, onClick: report }]} close={close} />, { name: "more" });

  const search = () => sheet.open((close) => <SearchPanel close={close} />, { title: t("a11y.search"), tall: true, name: "search" });

  const bring = () => sheet.open((close) => <BringPanel close={close} />, { title: t("bring.title"), name: "bring" });

  const go = (href: string) => router.push(href);

  /** PDF s „generovaním“ (krátke čakanie, aby to pôsobilo reálne). */
  const pdf = (file: string, lines: PdfLine[], track: string) => {
    toast(t("pdf.preparing"));
    log("action", track, { subor: file });
    setTimeout(() => {
      downloadBlob(file, makePdf(lines));
      toast(t("pdf.ready", { file }));
    }, 900);
  };

  const pdfHead = (title: string): PdfLine[] => [
    { text: "UVLF Košice · " + t("app.name"), size: 9, color: "muted", gap: 16 },
    { text: title, size: 22, bold: true, gap: 6 },
    { text: t("pdf.student", { g: term.group }), size: 10, color: "muted", gap: 14 },
  ];
  const pdfFoot = (): PdfLine[] => [{ text: t("pdf.generated", { date: new Date().toLocaleString(app.lang === "en" ? "en-GB" : "sk-SK") }), size: 8, color: "muted", gap: 0 }];

  const profilePdf = () => {
    const lines: PdfLine[] = [...pdfHead(t("pdf.profile_title"))];
    lines.push({ text: t("pdf.clinical", { done: CLINICAL_DONE, total: CLINICAL_TOTAL }), size: 13, bold: true, gap: 10 });
    for (const k of Object.keys(PRACTICES) as PracticeKey[]) {
      const p = PRACTICES[k];
      lines.push({ text: `${t(`practice.${k}`)} – ${t("pavilion", { n: p.pavilion })}`, bold: true, gap: 0 });
      lines.push({ text: `${p.done} / ${p.total} h (${Math.round((p.done / p.total) * 100)} %) · ${p.doctor}`, color: "muted", gap: 2 });
      const bl = BLOCKS.filter((b) => b.prax === k);
      const dn = bl.filter((b) => b.done).map((b) => `${f.date(b.start, true)} (${b.year}. r.)`);
      const pl = bl.filter((b) => !b.done).map((b) => f.date(b.term ? term.start : b.start, true));
      if (dn.length) lines.push({ text: `${t("pdf.blocks")} ${dn.join(", ")}`, size: 9, color: "muted", gap: 1 });
      if (pl.length) lines.push({ text: `${t("pdf.planned")} ${pl.join(", ")}`, size: 9, color: "muted", gap: 1 });
      lines.push({ text: "", gap: 6 });
    }
    lines.push({ text: `${t("practice.male")}: ${f.range(term.start, term.end)} · ${t("group", { g: term.group })}`, bold: true, gap: 20, color: "accent" });
    pdf("prehlad-praxe.pdf", [...lines, ...pdfFoot()], "pdf_profil");
  };

  const logbookPdf = (prax: PracticeKey) => {
    const lines: PdfLine[] = [...pdfHead(`${t("pdf.logbook_title")} – ${t(`practice.${prax}`)}`)];
    const weeks = LOGBOOK[prax] ?? [];
    if (!weeks.length) lines.push({ text: t("pdf.no_records"), color: "muted" });
    for (const w of weeks) {
      lines.push({ text: t("pdf.week", { date: f.date(w.start, true), doctor: w.doctor, signed: f.date(w.signed) }) + ` · ${w.year}. r.`, bold: true, size: 12, gap: 4 });
      w.days.forEach((d, i) => lines.push({ text: `${t("pdf.day", { n: i + 1 })}: ${t(d)} · 7:30 – 13:30 · 6 h`, gap: 2 }));
      lines.push({ text: "", gap: 10 });
    }
    pdf(`zaznamnik-${prax}.pdf`, [...lines, ...pdfFoot()], "pdf_zaznamnik");
  };

  const forgot = () => sheet.open((close) => <ForgotPanel close={close} />, { title: t("forgot.title"), name: "forgot" });

  const notifSettings = () => sheet.open((close) => <NotifPanel close={close} />, { title: t("notifset.title"), name: "notifikacie" });

  const period = (cur: string, set: (p: string) => void) =>
    sheet.open((close) => (
      <div className="actions">
        {(["whole", "y6", "y5"] as const).map((k) => (
          <button key={k} type="button" className={`action ${cur === k ? "action--on" : ""}`} data-track={`profil:obdobie_${k}`} onClick={() => { close(); set(k); toast(t("period.shown", { p: t(`period.${k}`) })); }}>
            <span className="action__ico">{cur === k ? <Icon name="check-sm" size={16} /> : <Icon name="calendar" size={18} />}</span>
            <span>{t(`period.${k}`)}</span>
          </button>
        ))}
      </div>
    ), { title: t("period.title"), name: "obdobie" });

  return { sheet, report, help, share, ics, refresh, more, search, bring, go, profilePdf, logbookPdf, forgot, notifSettings, period };
}

/* ---------------- panely ---------------- */

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function SearchPanel({ close }: { close: () => void }) {
  const { t, f, log, state } = useApp();
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setTimeout(() => ref.current?.focus(), 60);
  }, []);

  type R = { group: string; icon: string; label: string; sub: string; href: string; extra: string };
  const all = useMemo<R[]>(() => {
    const scr: [string, string, string, string][] = [
      ["screen.home", "/", "home", "domov uvod"], ["screen.terms", "/terminy", "calendar", "terminy prax zapis"],
      ["screen.calendar", "/kalendar", "calendar", "kalendar mesiac"], ["screen.swap", "/vymena", "repeat", "vymena swap"],
      ["screen.requests", "/vymena/ziadosti", "repeat", "ziadosti vymena"], ["screen.places", "/pracoviska", "map", "mapa pracoviska kliniky"],
      ["screen.nav", "/navigacia?ciel=male", "nav", "navigacia cesta trasa"], ["screen.logbook", "/zaznamnik", "book", "zaznamnik dennik"],
      ["screen.profile", "/profil", "user", "profil hodiny"], ["screen.settings", "/nastavenia", "gear", "nastavenia jazyk"], ["screen.notifs", "/upozornenia", "bell", "upozornenia notifikacie"],
    ];
    const r: R[] = scr.map(([k, href, icon, extra]) => ({ group: t("search.screens"), icon, label: t(k), sub: "", href, extra }));
    for (const k of Object.keys(PRACTICES) as PracticeKey[]) {
      const p = PRACTICES[k];
      const dest = isDest(k) ? DESTS[k] : null;
      r.push({
        group: t("search.places"), icon: p.icon, label: t(`practice.${k}`),
        sub: `${t("pavilion", { n: p.pavilion })}${dest ? " · " + t("places.walk", { min: walkMin(routeMeters(dest.route)), m: routeMeters(dest.route) }) : ""}`,
        href: dest ? `/pracoviska?ciel=${k}` : `/zaznamnik?prax=${k}`, extra: `pavilon ${p.pavilion}`,
      });
    }
    for (const k of Object.keys(TERMS) as TermKey[]) {
      const x = TERMS[k];
      const mine = state.term_key === k;
      r.push({
        group: t("search.terms"), icon: "calendar", label: `${t("group", { g: x.group })} · ${f.range(x.start, x.end)}`,
        sub: mine ? t("practice.male") : t("more.swap"), href: mine ? "/termin" : "/vymena", extra: f.monthName(Number(x.start.slice(5, 7)) - 1) + " " + x.start,
      });
    }
    return r;
  }, [t, f, state.term_key]);

  const qq = norm(q.trim());
  const res = qq ? all.filter((r) => norm(`${r.label} ${r.sub} ${r.extra}`).includes(qq)) : all.filter((r) => r.group !== t("search.terms")).slice(0, 0);
  const suggest = ["kone", "december", t("screen.swap").split(" ")[0].toLowerCase(), "pavilón 12"];

  useEffect(() => {
    if (!qq) return;
    const id = setTimeout(() => log("action", "hladanie", { q: q.trim(), vysledky: res.length }), 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qq]);

  const groups = [...new Set(res.map((r) => r.group))];

  return (
    <div className="search">
      <label className="field" style={{ height: 52 }}>
        <Icon name="search" size={20} />
        <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search.placeholder")} aria-label={t("a11y.search")} enterKeyHint="search" />
        {q && <button type="button" className="field__eye" aria-label={t("close")} onClick={() => setQ("")}><Icon name="x" size={16} /></button>}
      </label>
      {!qq && (
        <div>
          <p className="t-cap muted" style={{ margin: "4px 4px 8px" }}>{t("search.recent")}</p>
          <div className="chips" style={{ flexWrap: "wrap" }}>
            {suggest.map((s) => <button key={s} type="button" className="chip" onClick={() => setQ(s)} data-track={`hladanie:navrh_${s}`}>{s}</button>)}
          </div>
        </div>
      )}
      {qq && !res.length && <p className="t-body muted" style={{ padding: "12px 4px" }}>{t("search.empty", { q: q.trim() })}<br />{t("search.hint")}</p>}
      {groups.map((g) => (
        <div key={g}>
          <p className="t-cap muted" style={{ margin: "6px 4px 2px" }}>{g}</p>
          <div className="rows">
            {res.filter((r) => r.group === g).map((r) => (
              <L key={r.href + r.label} className="place place--mine" href={r.href} onClick={close} data-track={`hladanie:vysledok:${r.href}`}>
                <span className="place__ico"><Icon name={r.icon} size={18} /></span>
                <span className="place__body"><span className="t-bm">{r.label}</span>{r.sub && <span className="t-cap muted">{r.sub}</span>}</span>
                <Icon name="arrowR" size={18} />
              </L>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReportPanel({ close }: { close: () => void }) {
  const { t, log, toast } = useApp();
  const [txt, setTxt] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <>
      <p className="t-body muted">{t("report.text")}</p>
      <textarea className="textarea" rows={4} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t("report.placeholder")} autoFocus />
      <button
        type="button" className="btn btn--dark" disabled={!txt.trim() || sending} data-track="nahlasit:odoslat"
        onClick={() => {
          setSending(true);
          log("feedback", "nahlasenie_problemu", { text: txt.trim().slice(0, 500), obrazovka: location.pathname });
          setTimeout(() => { close(); toast(t("report.sent")); }, 700);
        }}
      >
        {sending ? <span className="spin" /> : t("send")}
      </button>
    </>
  );
}

function BringPanel({ close }: { close: () => void }) {
  const { t, log } = useApp();
  const [prefs, setPrefs] = usePrefs();
  const items = ["coat", "steth", "shoes", "thermo", "book"];
  const all = items.every((i) => prefs.bring.includes(i));
  return (
    <>
      <p className="t-body muted">{t("bring.text")}</p>
      <div className="checks">
        {items.map((i) => {
          const on = prefs.bring.includes(i);
          return (
            <button key={i} type="button" className={`check ${on ? "check--on" : ""}`} aria-pressed={on} data-track={`priniest:${i}`}
              onClick={() => setPrefs((p) => ({ ...p, bring: on ? p.bring.filter((x) => x !== i) : [...p.bring, i] }))}>
              <span className="check__box">{on && <Icon name="check-sm" size={14} />}</span>
              <span>{t(`bring.${i}`)}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className={`btn ${all ? "btn--lime" : "btn--dark"}`} onClick={() => { log("action", "priniest_hotovo", { pocet: prefs.bring.length }); close(); }}>
        {all ? t("bring.ready") : t("done")}
      </button>
    </>
  );
}

function ForgotPanel({ close }: { close: () => void }) {
  const { t } = useApp();
  const [email, setEmail] = useState("");
  const [st, setSt] = useState<"form" | "sending" | "ok">("form");
  const [err, setErr] = useState(false);
  if (st === "ok")
    return (
      <>
        <span className="big-ok"><Icon name="mail" size={28} /></span>
        <p className="t-heading" style={{ textAlign: "center" }}>{t("forgot.ok_title")}</p>
        <p className="t-body muted" style={{ textAlign: "center" }}>{t("forgot.ok_text", { email })}</p>
        <button type="button" className="btn btn--dark" onClick={close}>{t("done")}</button>
      </>
    );
  return (
    <form
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) return setErr(true);
        setSt("sending");
        setTimeout(() => setSt("ok"), 1100);
      }}
    >
      <p className="t-body muted">{t("forgot.text")}</p>
      <label className="field">
        <Icon name="mail" size={20} />
        <span className="field__body">
          <span className="field__label">{t("login.email")}</span>
          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(false); }} placeholder="meno@student.uvlf.sk" autoFocus autoComplete="email" />
        </span>
      </label>
      {err && <p className="form-error">{t("forgot.invalid")}</p>}
      <button type="submit" className="btn btn--dark" disabled={st === "sending"} data-track="zabudnute_heslo:odoslat">
        {st === "sending" ? <><span className="spin" />{t("forgot.sending")}</> : t("forgot.send")}
      </button>
    </form>
  );
}

function NotifPanel({ close }: { close: () => void }) {
  const { t, log, toast } = useApp();
  const sheet = useSheet();
  const [prefs, setPrefs] = usePrefs();
  const rows = [["push", "bell"], ["email", "mail"], ["remind", "clock"], ["swaps", "repeat"]] as const;
  return (
    <>
      <div className="toggles">
        {rows.map(([k, icon]) => (
          <label key={k} className="toggle-row">
            <span className="setting-row__ico"><Icon name={icon} size={18} /></span>
            <span className="setting-row__body"><span className="t-bm">{t(`notifset.${k}`)}</span><span className="t-cap muted">{t(`notifset.${k}_sub`)}</span></span>
            <input type="checkbox" className="switch" checked={prefs[k]} data-track={`notifikacie:${k}`}
              onChange={(e) => { setPrefs((p) => ({ ...p, [k]: e.target.checked })); log("action", `notifikacie:${k}:${e.target.checked ? "zap" : "vyp"}`); }} />
          </label>
        ))}
      </div>
      <button type="button" className="btn btn--ghost" disabled={!prefs.push} data-track="notifikacie:test"
        onClick={() => { close(); setTimeout(() => sheet.push(t("notifset.test_title"), t("notifset.test_body")), 600); }}>
        <Icon name="bell" size={18} />{t("notifset.test")}
      </button>
      <button type="button" className="btn btn--dark" onClick={() => { close(); toast(t("notifset.saved")); }}>{t("save")}</button>
    </>
  );
}

export function notifSummary(p: Prefs, t: (k: string, v?: Record<string, string | number>) => string) {
  const n = [p.push, p.email, p.remind, p.swaps].filter(Boolean).length;
  return n ? t("notifset.on", { n }) : t("notifset.off");
}

/** Hodiny pre zvolené obdobie – počítané z blokov praxe. */
export function periodHours(period: string): [number, number] {
  if (period === "y6" || period === "y5") {
    const h = yearHours(period === "y6" ? 6 : 5);
    return [h.done, h.plan];
  }
  return [CLINICAL_DONE, CLINICAL_TOTAL];
}
