"use client";

import { useEffect } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { useNotifs, usePrefs, useSheets } from "@/components/sheets";
import { HBtn, HeaderBar, L } from "@/components/ui";

export default function Notifications() {
  const { t, log } = useApp();
  const notifs = useNotifs();
  const [prefs, setPrefs] = usePrefs();
  const ui = useSheets();
  const unseen = notifs.filter((n) => n.fresh && !prefs.seen.includes(n.id));

  // po 1,5 s na obrazovke sa nové upozornenia považujú za prečítané (bodka na zvončeku zmizne)
  useEffect(() => {
    if (!unseen.length) return;
    const id = setTimeout(() => setPrefs((p) => ({ ...p, seen: [...new Set([...p.seen, ...unseen.map((n) => n.id)])] })), 1500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unseen.length]);

  const fresh = notifs.filter((n) => n.fresh);
  const older = notifs.filter((n) => !n.fresh);

  const row = (n: (typeof notifs)[number]) => {
    const isNew = unseen.some((u) => u.id === n.id);
    const inner = (
      <>
        <span className={`notif__ico ${n.lime ? "notif__ico--lime" : ""}`}><Icon name={n.icon} size={16} /></span>
        <span className="notif__body"><span className="t-bm">{n.title}</span><span className="t-cap muted">{n.when}</span></span>
        {isNew ? <span className="dot-new" aria-label={t("notifs.new")} /> : <Icon name="arrowR" size={16} />}
      </>
    );
    return n.href ? (
      <L key={n.id} className="notif" href={n.href} data-track={`upozornenia:${n.id}`}>{inner}</L>
    ) : (
      <button key={n.id} type="button" className="notif" onClick={ui.bring} data-track={`upozornenia:${n.id}`}>{inner}</button>
    );
  };

  return (
    <main className="content">
      <HeaderBar
        left={<HBtn icon="arrowL" label={t("back")} href="/" />}
        title={t("notifs.title")}
        right={<HBtn icon="gear" label={t("notifset.title")} onClick={ui.notifSettings} track="upozornenia:nastavenia" />}
      />
      <section className="surface notif-box">
        <div className="row-between" style={{ paddingBottom: 6 }}>
          <p className="t-label">{t("notifs.new")}</p>
          <button type="button" className="t-cap muted" data-track="upozornenia:precitane"
            onClick={() => { setPrefs((p) => ({ ...p, seen: [...new Set([...p.seen, ...notifs.map((n) => n.id)])] })); log("action", "upozornenia_precitane"); }}>
            {unseen.length ? t("notifs.read_all") : t("notifs.all_read")}
          </button>
        </div>
        {fresh.map(row)}
      </section>
      <section className="surface notif-box">
        <p className="t-label" style={{ paddingBottom: 6 }}>{t("notifs.older")}</p>
        {older.map(row)}
      </section>
    </main>
  );
}
