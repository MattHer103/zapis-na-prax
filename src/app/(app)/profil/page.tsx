"use client";

import { useApp } from "@/components/AppProvider";
import { periodHours, usePrefs, useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { Gauge, HBtn, L, Ring } from "@/components/ui";
import { BLOCKS, CLINICAL_DONE, CLINICAL_TOTAL, CLINICS_FINISHED, EXTERNAL, PRACTICES, yearHours, type PracticeKey } from "@/lib/data";


export default function Profile() {
  const { state: tester, t, f, term } = useApp();
  const ui = useSheets();
  const [prefs, setPrefs] = usePrefs();
  const [hDone, hTotal] = periodHours(prefs.period);
  const y5 = yearHours(5);
  const y6 = yearHours(6);
  const barMax = Math.max(y5.plan, y6.plan);
  const nextDates = [term.start, ...Object.values(PRACTICES).map((p) => p.next).filter((x): x is string => !!x)].sort();
  const extDone = EXTERNAL.reduce((a, x) => a + x.hours, 0);
  const confirmed = !!tester.confirmed_at;
  const pct = Math.round((CLINICAL_DONE / CLINICAL_TOTAL) * 100);
  const clinics: PracticeKey[] = ["vtaky", "male", "kone", "prezuvavce", "osipane"];

  return (
    <main className="content">
      <header className="hdr">
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <span className="avatar avatar--44" aria-hidden="true">LK</span>
          <div style={{ minWidth: 0 }}>
            <p className="t-bm">Lucia Kováčová</p>
            <p className="t-cap muted">{t("profile.study")}</p>
          </div>
        </div>
        <HBtn icon="gear" label={t("settings.title")} href="/nastavenia" />
      </header>

      <section className="hours">
        <div className="row-between">
          <p className="t-label">{t("detail.clinical")}</p>
          <button type="button" className="select-pill" data-track="profil:obdobie" onClick={() => ui.period(prefs.period, (k) => setPrefs((p) => ({ ...p, period: k })))}>{t(`period.${prefs.period}`)}<Icon name="chevD" size={14} /></button>
        </div>
        <div className="gauge">
          <Gauge done={hDone} total={hTotal} />
          <div className="gauge__val"><p>{hDone}</p><p className="t-cap">{t("profile.of_hours", { n: hTotal })}</p></div>
        </div>
        <div className="row-between"><p className="t-cap">0 h</p><p className="t-label">{t("profile.pct", { n: Math.round((hDone / hTotal) * 100) })}</p><p className="t-cap">{hTotal} h</p></div>
      </section>

      <div className="mini-stats">
        <div><p className="t-title">{CLINICS_FINISHED}/{Object.keys(PRACTICES).length}</p><p className="t-cap muted">{t("profile.clinics_done")}</p></div>
        <div><p className="t-title">{CLINICAL_TOTAL - CLINICAL_DONE} h</p><p className="t-cap muted">{t("profile.left")}</p></div>
        <div><p className="t-title nowrap">{f.date(nextDates[0])}</p><p className="t-cap muted">{t("profile.nearest")}</p></div>
      </div>

      <section className="surface p16" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="row-between"><p className="t-label">{t("profile.by_year")}</p><Icon name="code" size={18} /></div>
        <div className="bars">
          {[1, 2, 3, 4, 5, 6].map((y) => (
            <div key={y} className={`bar ${y === 6 ? "bar--now" : ""}`}>
              {y === 6 ? (
                <>
                  <span className="bar__val">{y6.done} / {y6.plan}</span>
                  <span className="bar__col bar__col--plan" style={{ height: Math.round((130 * y6.plan) / barMax) }}><i style={{ height: Math.round((130 * y6.done) / barMax) }} /></span>
                </>
              ) : y === 5 ? (
                <>
                  <span className="bar__val">{y5.done}</span>
                  <span className="bar__col bar__col--done" style={{ height: Math.round((130 * y5.done) / barMax) }} />
                </>
              ) : (
                <>
                  <span className="bar__val">–</span>
                  <span className="bar__col" style={{ height: 10 }} />
                </>
              )}
              <span className="bar__lbl">{y}.</span>
            </div>
          ))}
        </div>
        <div className="legend legend-sq" style={{ padding: 0 }}>
          <span><i style={{ background: "var(--sage)" }} />{t("profile.legend_done")}</span>
          <span><i style={{ background: "var(--lime)" }} />{t("profile.legend_year")}</span>
          <span><i style={{ border: "1px dashed var(--text-3)" }} />{t("profile.legend_plan")}</span>
        </div>
      </section>

      <section className="surface" style={{ padding: "14px 16px 6px" }}>
        <div className="row-between" style={{ paddingBottom: 6 }}><p className="t-label">{t("detail.clinical")}</p><p className="t-cap muted">{t("profile.n_clinics", { n: Object.keys(PRACTICES).length })}</p></div>
        {clinics.map((k) => {
          const p = PRACTICES[k];
          const pc = Math.round((p.done / p.total) * 100);
          const all = BLOCKS.filter((b) => b.prax === k).length;
          const dn = BLOCKS.filter((b) => b.prax === k && b.done).length;
          const sub = k === "male" ? ` · ${t("profile.next_block", { range: f.range(term.start, term.end) })}` : p.next ? ` · ${t("profile.next_block", { range: f.date(p.next) })}` : "";
          const weeks = t("profile.blocks", { done: dn, all });
          return (
            <L key={k} className="clinic" href={k === "male" ? "/termin" : `/zaznamnik?prax=${k}`} data-track={`profil:klinika_${k}`}>
              <Ring pct={pc} />
              <div className="clinic__body">
                <p className="clinic__name"><Icon name={p.icon} size={16} />{t(`practice.${k}`)}</p>
                <p className="t-cap muted">{p.done} / {p.total} h · {weeks}{sub}</p>
              </div>
              {p.done >= p.total && <span className="tag tag--done">{t("done.ok")}</span>}
              {k === "male" && <span className={`tag ${confirmed ? "tag--done" : ""}`}>{confirmed ? t("stat.confirmed") : t("terms.to_confirm")}</span>}
            </L>
          );
        })}
      </section>

      <section className="surface ext">
        <div className="ext__head">
          <span className="ext__ico"><Icon name="kufrik" size={22} /></span>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="row-between"><p className="t-label">{t("profile.external")}</p><p style={{ fontSize: 15, fontWeight: 500 }}>{Math.round((extDone / 280) * 100)} %</p></div>
            <div className="progress" style={{ height: 6, background: "var(--chip)" }}><i style={{ width: "100%", background: "#142459" }} /></div>
            <p className="muted" style={{ fontSize: 12 }}>{extDone} / 280 h · {t("profile.all_done")}</p>
          </div>
        </div>
        <div className="divider" style={{ background: "var(--chip)" }} />
        {EXTERNAL.map((x) => (
          <div key={x.key} className="ext-row">
            <span className="ext-row__ico"><Icon name={x.key} size={20} /></span>
            <div style={{ flex: 1, minWidth: 0 }}><p className="t-bm">{t(`ext.${x.key}`)}</p><p className="muted" style={{ fontSize: 12 }}>{t("ext.row", { y: x.year })}</p></div>
            <p className="t-bm nowrap">{x.hours} h</p>
            <span className="ext-row__ok" aria-label={t("ext.ok")}><Icon name="check-sm" size={14} /></span>
          </div>
        ))}
        <div className="info info--blue"><Icon name="info" size={18} /><p>{t("profile.ext_info")}</p></div>
      </section>

      <section className="logbook-card">
        <div className="row-between" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <p className="t-heading">{t("logbook.title")}</p>
            <p className="t-cap" style={{ color: "var(--sage)" }}>{t("profile.logbook_text")}</p>
          </div>
          <span className="logbook-card__ico"><Icon name="book" size={16} /></span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <L className="pill pill--lime" href="/zaznamnik" data-track="profil:otvorit_zaznamnik" style={{ padding: "10px 14px 10px 16px" }}>{t("open")}<Icon name="arrowUR" size={14} /></L>
          <button type="button" className="pill pill--white-line" data-track="profil:stiahnut_pdf" onClick={ui.profilePdf}>{t("profile.pdf")}</button>
        </div>
      </section>

      <L className="setting-row" href="/nastavenia" data-track="profil:nastavenia">
        <span className="setting-row__ico"><Icon name="gear" size={20} /></span>
        <span className="setting-row__body"><span className="t-bm">{t("settings.title")}</span><span className="t-cap muted">{t("settings.sub")}</span></span>
        <Icon name="arrowR" size={20} />
      </L>
    </main>
  );
}
