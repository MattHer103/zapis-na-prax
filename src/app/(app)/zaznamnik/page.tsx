"use client";

import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { HBtn, HeaderBar, L } from "@/components/ui";
import { CLINICAL_DONE, HOURS_PER_DAY, isPracticeKey, LOGBOOK, PRACTICES, type PracticeKey } from "@/lib/data";
import { addDays, parse } from "@/lib/format";

const ORDER: PracticeKey[] = ["prezuvavce", "kone", "vtaky", "osipane", "male"];

export default function Logbook() {
  const sp = useSearchParams();
  const qp = sp.get("prax");
  const qw = sp.get("w");
  const prax: PracticeKey = isPracticeKey(qp) ? qp : "prezuvavce";
  const weeks = LOGBOOK[prax] ?? [];
  const wi = qw !== null ? Math.max(0, Math.min(weeks.length - 1, Number(qw) || 0)) : Math.max(0, weeks.length - 1);
  const { t, f, lang } = useApp();
  const ui = useSheets();
  const back = "/profil";
  const p = PRACTICES[prax];
  const week = weeks[wi];

  let title = "";
  if (week) {
    const s = parse(week.start), e = addDays(s, 4);
    title = lang === "en" ? `${s.getUTCDate()}–${e.getUTCDate()} ${f.monthName(e.getUTCMonth())}` : `${s.getUTCDate()}. – ${e.getUTCDate()}. ${f.monthName(e.getUTCMonth())}`;
  }

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="arrowL" label={t("back")} href={back} />} title={t("logbook.title")} right={<HBtn icon="download" label={t("logbook.download")} onClick={() => ui.logbookPdf(prax)} track="zaznamnik:stiahnut_pdf" />} />

      <label className="picker">
        <span className="picker__ico"><Icon name={p.icon} size={16} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="t-bm" style={{ display: "block" }}>{t(`practice.${prax}`)}</span>
          <span className="t-cap muted">{t(`logbook.clinic_${prax}`)} · {t("pavilion", { n: p.pavilion })}</span>
        </span>
        <Icon name="chevD" size={18} />
        <select aria-label={t("logbook.choose")} data-nav="/zaznamnik?prax=" data-track="zaznamnik:vyber" defaultValue={prax} key={prax}>
          {ORDER.map((k) => <option key={k} value={k}>{t(`practice.${k}`)}</option>)}
        </select>
      </label>

      {week ? (
        <>
          <div className="row-between">
            {wi > 0 ? (
              <L className="icon-btn icon-btn--sm icon-btn--white" href={`/zaznamnik?prax=${prax}&w=${wi - 1}`} aria-label={t("logbook.prev")} data-track="zaznamnik:predosly_tyzden"><Icon name="chevL" size={14} /></L>
            ) : <span className="icon-btn icon-btn--sm icon-btn--white" style={{ opacity: 0.4 }}><Icon name="chevL" size={14} /></span>}
            <div style={{ textAlign: "center" }}>
              <p className="t-bm">{title}</p>
              <p className="t-cap muted">{t(Number(week.start.slice(5, 7)) >= 9 || Number(week.start.slice(5, 7)) <= 1 ? "sem.zs" : "sem.ls", { y: week.year })}</p>
            </div>
            {wi < weeks.length - 1 ? (
              <L className="icon-btn icon-btn--sm icon-btn--white" href={`/zaznamnik?prax=${prax}&w=${wi + 1}`} aria-label={t("logbook.next")} data-track="zaznamnik:dalsi_tyzden"><Icon name="chevR" size={14} /></L>
            ) : <span className="icon-btn icon-btn--sm icon-btn--white" style={{ opacity: 0.4 }}><Icon name="chevR" size={14} /></span>}
          </div>

          <div className="wk-sum">
            <div><p className="t-bm">{week.days.length * HOURS_PER_DAY} h</p><p className="t-cap">{t("logbook.this_week")}</p></div>
            <div><p className="t-bm nowrap">{p.done} / {p.total} h</p><p className="t-cap muted">{t("logbook.this_practice")}</p></div>
            <div><p className="t-bm">{CLINICAL_DONE} h</p><p className="t-cap muted">{t("logbook.total")}</p></div>
          </div>

          <div className="surface att">
            {week.days.map((act, i) => {
              const day = addDays(parse(week.start), i);
              return (
                <div key={i} className="att-row">
                  <div className="att-date"><p className="t-cap muted">{f.dayShort(day)}</p><p className="t-bm">{day.getUTCDate()}</p></div>
                  <div className="att-body"><p className="t-bm">7:30 – 13:30</p><p className="t-cap muted">{t(act)}</p></div>
                  <div className="att-right"><p className="t-bm">{HOURS_PER_DAY} h</p><span className="signed">{t("logbook.signed")}<Icon name="check-sm" size={12} /></span></div>
                </div>
              );
            })}
          </div>
          <p className="t-cap muted" style={{ display: "flex", gap: 8, alignItems: "center", paddingLeft: 4 }}>
            <Icon name="pen" size={14} />
            {t("logbook.confirmed_by", { doc: week.doctor, clinic: t(`logbook.clinic_${prax}`), date: f.date(week.signed, true) })}
          </p>
        </>
      ) : (
        <div className="empty">{t("logbook.empty")}</div>
      )}
    </main>
  );
}
