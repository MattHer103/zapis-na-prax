"use client";

import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { HBtn, HeaderBar, L } from "@/components/ui";
import { BLOCKS, CLINICS_FINISHED, CONFIRM_DEADLINE, HOURS_PER_BLOCK, PRACTICES, type PracticeKey } from "@/lib/data";

const YEARS = ["all", "3", "4", "5", "6"] as const;

export default function Terms() {
  const r = useSearchParams().get("rocnik") || "";
  const year = (YEARS as readonly string[]).includes(r) ? r : "6";
  const { state: tester, t, f, term } = useApp();
  const ui = useSheets();
  const confirmed = !!tester.confirmed_at;
  const show6 = year === "all" || year === "6";
  const show5 = year === "all" || year === "5";
  const nClinics = Object.keys(PRACTICES).length;
  const toConfirm = confirmed ? 0 : 1;
  const ongoing = nClinics - CLINICS_FINISHED - toConfirm;
  const y5 = (Object.keys(PRACTICES) as PracticeKey[])
    .map((k) => ({ k, n: BLOCKS.filter((b) => b.prax === k && b.year === 5 && b.done).length }))
    .filter((x) => x.n > 0);

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="search" label={t("a11y.search")} onClick={ui.search} track="terminy:hladat" />} title={t("terms.title")} right={<HBtn icon="dots" label={t("a11y.more")} track="terminy:menu" onClick={() => ui.more([
          { icon: "calendar", label: t("more.calendar"), track: "terminy:menu_kalendar", onClick: () => ui.go("/kalendar") },
          { icon: "repeat", label: t("more.swap"), track: "terminy:menu_vymena", onClick: () => ui.go("/vymena") },
          { icon: "download", label: t("more.ics"), track: "terminy:menu_ics", onClick: ui.ics },
          { icon: "help", label: t("more.help"), track: "terminy:menu_help", onClick: () => ui.help("terms") },
        ], "terminy")} />} />

      <div className="chips">
        <span className="chip chip--on" aria-current="page">{t("terms.semester")}</span>
        <L className="chip" href="/kalendar" data-track="terminy:cip_kalendar">{t("terms.calendar")}</L>
      </div>

      <div className="filters" role="group" aria-label={t("terms.year")}>
        <span className="filters__label">{t("terms.year")}</span>
        {YEARS.map((y) => (
          <L key={y} className={`filter ${year === y ? "filter--on" : ""}`} href={`/terminy?rocnik=${y}`} data-track={`terminy:rocnik_${y}`} aria-current={year === y ? "true" : undefined}>
            {y === "all" ? t("all") : `${y}.`}
          </L>
        ))}
      </div>

      <section className="surface p16" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="row-between"><p className="t-label">{t("terms.status")}</p><Icon name="code" size={18} /></div>
        <div className="counts">
          <div className="count" style={{ background: "var(--sage)" }}><p className="t-xl">{CLINICS_FINISHED}</p><p>{t("terms.finished")}</p></div>
          <div className="count" style={{ background: "var(--lime)" }}><p className="t-xl">{toConfirm}</p><p>{t("terms.to_confirm")}</p></div>
          <div className="count" style={{ background: "#fff" }}><p className="t-xl">{ongoing}</p><p>{t("terms.ongoing")}</p></div>
        </div>
      </section>

      {show6 && (
        <>
          <p className="section-label">{t("terms.year6_title")}</p>
          <L className={`practice ${confirmed ? "" : "practice--hot"}`} href="/termin" data-track="terminy:male">
            <span className="practice__ico"><Icon name="pes" size={26} /></span>
            <p className="t-card practice__name">{t("practice.male")}</p>
            <div className="practice__meta">
              <p>{confirmed ? t("terms.from") : t("stat.confirm_by")}</p>
              <p>{f.date(confirmed ? term.start : CONFIRM_DEADLINE)}</p>
            </div>
            <Icon name="arrowR" size={20} />
          </L>
          {(["osipane", "kone", "prezuvavce"] as const).map((k) => {
            const p = PRACTICES[k];
            return (
              <L key={k} className="practice" href={`/zaznamnik?prax=${k}`} data-track={`terminy:${k}`}>
                <span className="practice__ico"><Icon name={p.icon} size={26} /></span>
                <p className="t-card practice__name">{t(`practice.${k}`)}</p>
                <div className="practice__meta">
                  <p>{p.next ? t("terms.next_block") : t("terms.state")}</p>
                  <p>{p.next ? f.date(p.next) : `${p.done} / ${p.total} h`}</p>
                </div>
                <Icon name="arrowR" size={20} />
              </L>
            );
          })}
        </>
      )}
      {show5 && (
        <>
          <p className="section-label">{t("terms.year5_title")}</p>
          {y5.map(({ k, n }) => {
            const p = PRACTICES[k];
            return (
              <L key={k} className="practice" href={`/zaznamnik?prax=${k}`} data-track={`terminy:r5_${k}`}>
                <span className="practice__ico"><Icon name={p.icon} size={26} /></span>
                <p className="t-card practice__name">{t(`practice.${k}`)}</p>
                <div className="practice__meta">
                  <p>{t("terms.finished")}</p>
                  <p className="nowrap">{n * HOURS_PER_BLOCK} h</p>
                </div>
                <Icon name="arrowR" size={20} />
              </L>
            );
          })}
        </>
      )}
      {!show5 && !show6 && (
        <>
          <p className="section-label">{t("terms.list", { y: year })}</p>
          <div className="empty">{t("terms.empty_year")}</div>
        </>
      )}
    </main>
  );
}
