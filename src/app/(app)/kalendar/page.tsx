"use client";

import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { HBtn, HeaderBar, L } from "@/components/ui";
import { BLOCKS, DEMO_TODAY, EXAMS, HOLIDAYS, TERMS, type TermKey } from "@/lib/data";
import { addDays, dow, parse, ymd } from "@/lib/format";

export default function Calendar() {
  const qm = useSearchParams().get("m") || "";
  const { state: tester, t, f, term } = useApp();
  const ui = useSheets();
  const m = /^\d{4}-\d{2}$/.test(qm) ? qm : term.start.slice(0, 7);
  const first = parse(m + "-01");
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  const gridStart = addDays(first, -dow(first));
  const gridEnd = addDays(last, 6 - dow(last));
  const prev = ymd(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() - 1, 1))).slice(0, 7);
  const next = ymd(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1))).slice(0, 7);
  const back = "/terminy";

  const inRange = (d: string, a: string, b: string) => d >= a && d <= b;
  const days: Date[] = [];
  for (let x = gridStart; x <= gridEnd; x = addDays(x, 1)) days.push(x);
  const weekDays: Date[] = [];
  for (let x = parse(term.start); x <= parse(term.end); x = addDays(x, 1)) weekDays.push(x);

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="x" label={t("a11y.close")} href={back} />} title={t("cal.title")} right={<HBtn icon="dots" label={t("a11y.more")} track="kalendar:menu" onClick={() => ui.more([
          { icon: "calendar", label: t("more.today"), track: "kalendar:menu_dnes", onClick: () => ui.go("/kalendar?m=2026-11") },
          { icon: "download", label: t("more.ics"), track: "kalendar:menu_ics", onClick: ui.ics },
          { icon: "help", label: t("more.help"), track: "kalendar:menu_help", onClick: () => ui.help("calendar") },
        ], "kalendar")} />} />

      <div className="chips">
        <L className="chip" href="/terminy" data-track="kalendar:cip_semester">{t("terms.semester")}</L>
        <span className="chip chip--on" aria-current="page">{t("terms.calendar")}</span>
        <HBtn icon="search" label={t("a11y.search")} className="icon-btn--sm" onClick={ui.search} track="kalendar:hladat" />
      </div>

      <section className="surface month" aria-label={f.monthTitle(first)}>
        <div className="row-between" style={{ padding: "0 4px 4px" }}>
          <p className="t-label">{f.monthTitle(first)}</p>
          <div className="month__nav">
            <L className="icon-btn icon-btn--sm icon-btn--white" href={`/kalendar?m=${prev}`} aria-label={t("cal.prev")} data-track="kalendar:predosly"><Icon name="chevL" size={14} /></L>
            <L className="icon-btn icon-btn--sm icon-btn--white" href={`/kalendar?m=${next}`} aria-label={t("cal.next")} data-track="kalendar:dalsi"><Icon name="chevR" size={14} /></L>
          </div>
        </div>
        <div className="cal">
          {f.weekdayNames.map((n) => <span key={n} className="cal__dow">{n}</span>)}
          {days.map((x) => {
            const d = ymd(x);
            const cls = ["day"];
            let href: string | null = null;
            if (x.getUTCMonth() !== first.getUTCMonth()) cls.push("day--muted");
            else if (HOLIDAYS.includes(d)) cls.push("day--hol");
            else if (dow(x) >= 5) cls.push("day--muted");
            else if (inRange(d, term.start, term.end)) {
              cls.push("day--mine");
              if (d === term.start) cls.push("day--start");
              href = "/termin";
            } else {
              const swap = (Object.keys(TERMS) as TermKey[]).some((k) => k !== tester.term_key && inRange(d, TERMS[k].start, TERMS[k].end));
              const blk = BLOCKS.find((b) => !b.term && inRange(d, b.start, ymd(addDays(parse(b.start), 4))));
              if (swap) { cls.push("day--past"); href = "/vymena"; }
              else if (blk) { cls.push("day--block"); if (d === blk.start) cls.push("day--start"); href = `/zaznamnik?prax=${blk.prax}`; }
              else cls.push("day--work");
              if (EXAMS.includes(d)) cls.push("day--exam");
            }
            if (d === DEMO_TODAY) cls.push("day--today");
            return href ? (
              <L key={d} className={cls.join(" ")} href={href} data-track={`kalendar:den_${d}`}>{x.getUTCDate()}</L>
            ) : (
              <span key={d} className={cls.join(" ")}>{x.getUTCDate()}</span>
            );
          })}
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--lime)" }} />{t("cal.mine")}</span>
          <span><i style={{ background: "var(--chip)" }} />{t("cal.swap")}</span>
          <span><i style={{ background: "var(--sage)" }} />{t("cal.other")}</span>
          <span><i style={{ background: "var(--orange)", width: 6, height: 6 }} />{t("cal.exam")}</span>
          <span><i style={{ border: "1px solid #7d859e" }} />{t("cal.holiday")}</span>
        </div>
      </section>

      <p className="t-label">{t("cal.week")}</p>
      {weekDays.map((x, i) => (
        <L key={i} className="week-day" href="/termin" data-track={`kalendar:tyzden_${x.getUTCDate()}`}>
          <div className="week-day__date">
            <p className="t-num">{x.getUTCDate()}</p>
            <p className="t-cap muted">{f.monthName(x.getUTCMonth(), true)}, {f.dayLong(x)}</p>
          </div>
          <span className="week-day__sep" />
          <div className="week-day__body">
            <div className="week-day__times"><span>7:30</span><span>11:00</span><span>14:00</span></div>
            <div className="events">
              <span className="event event--grow"><Icon name="pes" size={12} />{t("practice.male")} · P 12</span>
              {i === 1 && <span className="event event--white"><Icon name="book" size={12} />{t("cal.seminar")}</span>}
              {term.collision && i === 2 && <span className="event event--warn"><Icon name="alert" size={12} />{t("cal.lecture")}</span>}
            </div>
          </div>
        </L>
      ))}
    </main>
  );
}
