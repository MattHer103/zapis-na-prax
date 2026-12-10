"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { notifSummary, usePrefs, useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { ActionForm, HBtn, HeaderBar } from "@/components/ui";
import { download, logToCsv } from "@/lib/state";

export default function Settings() {
  const { state, t, lang, a, log } = useApp();
  const ui = useSheets();
  const [prefs] = usePrefs();
  const router = useRouter();
  const [count, setCount] = useState(0);
  useEffect(() => setCount(a.exportLog().length), [a]);

  const exportCsv = () => {
    const l = a.exportLog();
    log("action", "export_logu", { udalosti: l.length });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    download(`zapis-na-prax-log-${stamp}.csv`, logToCsv(a.exportLog()), "text/csv;charset=utf-8");
  };

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="arrowL" label={t("back")} href="/profil" />} title={t("settings.title")} right={<span style={{ width: 44 }} />} />

      <section className="surface p16" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <p className="t-label">{t("settings.lang")}</p>
        <div className="seg" role="group" aria-label={t("settings.lang")}>
          {(["sk", "en"] as const).map((l) => (
            <button key={l} type="button" className={lang === l ? "on" : ""} aria-pressed={lang === l} onClick={() => a.setLang(l)} data-track={`nastavenia:jazyk_${l}`}>
              {l === "sk" ? "Slovenčina" : "English"}
            </button>
          ))}
        </div>
      </section>

      <button type="button" className="setting-row" data-track="nastavenia:notifikacie" onClick={ui.notifSettings}>
        <span className="setting-row__ico"><Icon name="bell" size={20} /></span>
        <span className="setting-row__body"><span className="t-bm">{t("settings.notifications")}</span><span className="t-cap muted">{notifSummary(prefs, t)}</span></span>
        <Icon name="arrowR" size={20} />
      </button>

      <p className="section-label" style={{ marginTop: 8 }}>{t("settings.testing")}</p>
      <div className="surface p16" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <p className="t-cap muted">{t("settings.tester")}</p>
        <p className="t-heading">{state.tester}</p>
      </div>

      <button type="button" className="setting-row" onClick={exportCsv} data-track="nastavenia:export_logu">
        <span className="setting-row__ico"><Icon name="download" size={20} /></span>
        <span className="setting-row__body"><span className="t-bm">{t("settings.export")}</span><span className="t-cap muted">{t("settings.export_sub", { n: count })}</span></span>
      </button>

      <ActionForm run={() => { a.reset(); router.push("/"); }} confirm={{ title: t("settings.reset"), text: t("settings.reset_q"), ok: t("settings.reset_yes") }}>
        <button className="setting-row" type="submit" data-track="nastavenia:reset_dat">
          <span className="setting-row__ico"><Icon name="reset" size={20} /></span>
          <span className="setting-row__body"><span className="t-bm">{t("settings.reset")}</span><span className="t-cap muted">{t("settings.reset_sub")}</span></span>
        </button>
      </ActionForm>

      <ActionForm run={() => { a.logout(); router.replace("/prihlasenie/"); }}>
        <button className="setting-row" type="submit" data-track="nastavenia:odhlasit">
          <span className="setting-row__ico"><Icon name="logout" size={20} /></span>
          <span className="setting-row__body"><span className="t-bm">{t("settings.logout")}</span><span className="t-cap muted">{t("settings.logout_sub")}</span></span>
        </button>
      </ActionForm>
    </main>
  );
}
