"use client";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { HBtn, L } from "@/components/ui";
import { asset } from "@/lib/asset";
import { CLINICAL_DONE, CLINICAL_TOTAL, CONFIRM_DEADLINE, DEMO_TODAY, TERMS } from "@/lib/data";
import { daysUntil, parse } from "@/lib/format";
import { pendingSent, swapOffers, swapsOf } from "@/lib/state";

export default function Home() {
  const { state: tester, t, f, term } = useApp();
  const confirmed = !!tester.confirmed_at;
  const pending = pendingSent(tester);
  const pct = Math.round((CLINICAL_DONE / CLINICAL_TOTAL) * 100);

  // upozornenia – časť je dynamická podľa toho, čo tester urobil
  type N = { id: string; icon: string; lime: boolean; href?: string; title: string; when: string };
  const notifs: N[] = [];
  for (const s of swapsOf(tester, "sent")) {
    if (s.status === "accepted") notifs.push({ id: "vymena_prijata", icon: "repeat", lime: true, href: `/vymena/ziadost/${s.id}`, title: t("notif.swap_ok", { g: TERMS[s.term_key].group }), when: t("notif.just_now") });
    if (s.status === "rejected") notifs.push({ id: "vymena_zamietnuta", icon: "repeat", lime: false, href: `/vymena/ziadost/${s.id}`, title: t("notif.swap_no", { g: TERMS[s.term_key].group }), when: t("notif.just_now") });
  }
  if (confirmed) notifs.push({ id: "potvrdene", icon: "check-sm", lime: true, href: "/termin", title: t("notif.confirmed"), when: t("notif.just_now") });
  notifs.push({ id: "prideleny", icon: "pes", lime: !confirmed, href: "/termin", title: t("notif.assigned"), when: t("notif.today_at", { t: "8:12" }) });
  notifs.push({ id: "ponuka_6a", icon: "repeat", lime: false, href: "/vymena", title: t("notif.offer", { g: "6A", range: f.range(TERMS.nov30.start, TERMS.nov30.end) }), when: t("yesterday") });
  notifs.push({ id: "info_klinika", icon: "info", lime: false, title: t("notif.bring"), when: f.date("2026-11-07") });

  return (
    <main className="content">
      <header className="hdr">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="avatar" aria-hidden="true">LK</span>
          <p className="t-bm">{t("home.hello", { name: "Lucia" })}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <HBtn icon="search" label={t("a11y.search")} />
          <HBtn icon="bell" label={t("a11y.notifications")} className="badge-dot" />
        </div>
      </header>

      <h1 className="t-big">{t("home.title")}</h1>

      <L className={`hero ${confirmed ? "hero--done" : ""}`} href="/termin" data-track="home:karta">
        {!confirmed && (
          <span className="hero__pes" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/img/pes.svg")} alt="" width={162} height={152} />
          </span>
        )}
        <div className="row-between">
          <p className="t-label">{confirmed ? t("home.confirmed") : pending ? t("home.swap_pending") : t("home.to_confirm", { date: f.date(CONFIRM_DEADLINE) })}</p>
          <span className="round-btn" aria-hidden="true"><Icon name="arrowUR" size={16} /></span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <p className="t-big">{t("practice.male")}</p>
          <p className="t-cap">
            {f.dayShort(parse(term.start))} {f.date(term.start)} – {f.dayShort(parse(term.end))} {f.date(term.end)} · 7:30 – 14:00
            <br />
            {t("pavilion", { n: 12 })}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {confirmed ? (
            <span className="pill pill--dark" data-href="/pracoviska" data-track="home:kam_ist">{t("btn.where")}</span>
          ) : (
            <>
              <span className="pill pill--dark" data-href="/termin" data-track="home:potvrdit">{t("btn.confirm")}</span>
              <span className="pill pill--outline" data-href="/vymena" data-track="home:vymenit">{t("btn.swap")}</span>
            </>
          )}
        </div>
      </L>

      <nav className="quick" aria-label={t("home.quick")}>
        <L href="/kalendar" data-track="rychly:kalendar"><span className="quick__ico"><Icon name="calendar" size={20} /></span>{t("quick.calendar")}</L>
        <L href="/vymena" data-track="rychly:vymena"><span className="quick__ico"><Icon name="repeat" size={20} /></span>{t("quick.swap")}</L>
        <L href="/pracoviska" data-track="rychly:pracoviska"><span className="quick__ico"><Icon name="map" size={20} /></span>{t("quick.places")}</L>
        <L href="/zaznamnik" data-track="rychly:zaznamnik"><span className="quick__ico"><Icon name="book" size={20} /></span>{t("quick.logbook")}</L>
      </nav>

      <div className="row-between">
        <p className="t-label">{t("home.overview")}</p>
        <p className="t-cap muted">{t("today")} {f.date(DEMO_TODAY)}</p>
      </div>

      <div className="stats">
        <L className="stat" href="/kalendar" data-track="ukazovatel:do_praxe">
          <div className="stat__top"><span>{t("stat.to_practice")}</span><Icon name="clock" size={16} style={{ color: "var(--text)" }} /></div>
          <p className="t-num">{t("days", { n: daysUntil(term.start) })}</p>
          <p className="t-cap muted">{f.date(term.start)} · {t("practice.male")}</p>
        </L>
        <L className="stat" href="/termin" data-track="ukazovatel:potvrdit">
          {confirmed ? (
            <>
              <div className="stat__top"><span>{t("stat.status")}</span><Icon name="check-sm" size={16} style={{ color: "var(--text)" }} /></div>
              <p className="t-num">{t("stat.confirmed")}</p>
              <p className="t-cap muted">{t("stat.confirmed_sub")}</p>
            </>
          ) : (
            <>
              <div className="stat__top"><span>{t("stat.confirm_by")}</span><Icon name="alert" size={16} style={{ color: "var(--orange)" }} /></div>
              <p className="t-num">{t("days", { n: daysUntil(CONFIRM_DEADLINE) })}</p>
              <p className="t-cap muted">{t("stat.deadline", { date: f.date(CONFIRM_DEADLINE, true) })}</p>
            </>
          )}
        </L>
        <L className="stat" href="/profil" data-track="ukazovatel:splnene">
          <div className="stat__top"><span>{t("stat.done")}</span><Icon name="paw" size={16} style={{ color: "var(--text)" }} /></div>
          <p className="t-num">{pct} %</p>
          <p className="t-cap muted">{t("stat.hours", { done: CLINICAL_DONE, total: CLINICAL_TOTAL })}</p>
          <div className="progress"><i style={{ width: `${pct}%` }} /></div>
        </L>
        <L className="stat" href="/vymena" data-track="ukazovatel:ponuky">
          <div className="stat__top"><span>{t("stat.offers")}</span><Icon name="repeat" size={16} style={{ color: "var(--text)" }} /></div>
          <p className="t-num">{swapOffers(tester).length}</p>
          <p className="t-cap muted">{t("stat.offers_sub")}</p>
        </L>
      </div>

      <section className="surface notif-box" aria-labelledby="notif-h">
        <div className="row-between" style={{ paddingBottom: 6 }}>
          <p className="t-label" id="notif-h">{t("home.notifications")}</p>
          <button type="button" className="t-cap muted" data-soon="upozornenia:vsetky">{t("all")}</button>
        </div>
        {notifs.slice(0, 4).map((n) => {
          const inner = (
            <>
              <span className={`notif__ico ${n.lime ? "notif__ico--lime" : ""}`}><Icon name={n.icon} size={16} /></span>
              <span className="notif__body"><span className="t-bm">{n.title}</span><span className="t-cap muted">{n.when}</span></span>
              <Icon name="arrowR" size={16} />
            </>
          );
          return n.href ? (
            <L key={n.id} className="notif" href={n.href} data-track={`upozornenie:${n.id}`}>{inner}</L>
          ) : (
            <div key={n.id} className="notif" data-soon={`upozornenie:${n.id}`} role="button" tabIndex={0}>{inner}</div>
          );
        })}
      </section>
    </main>
  );
}
