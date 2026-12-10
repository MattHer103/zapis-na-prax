"use client";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { IcsButton, L } from "@/components/ui";
import { Confetti } from "@/components/Confetti";

export default function Confirmed() {
  const { t, f, term } = useApp();

  return (
    <main className="content content--gap16">
      <Confetti origin={[0.5, 0.3]} />
      <div className="spacer" />
      <div className="success" aria-hidden="true"><Icon name="check" size={36} /></div>
      <h1 className="t-h0">{t("done.title")}</h1>
      <p className="t-body muted">{t("done.text")}</p>
      <div className="surface kv-box">
        <div className="kv"><span className="kv__k">{t("done.term")}</span><span className="kv__v">{f.range(term.start, term.end)}</span></div>
        <div className="divider" />
        <div className="kv"><span className="kv__k">{t("detail.time")}</span><span className="kv__v">7:30 – 14:00</span></div>
        <div className="divider" />
        <div className="kv"><span className="kv__k">{t("detail.place")}</span><span className="kv__v">{t("pavilion", { n: 12 })}</span></div>
      </div>
      <div className="spacer" />
      <IcsButton className="btn btn--dark" track="zapisane:pridat_do_kalendara" />
      <L className="btn btn--ghost" href="/" data-track="zapisane:hotovo">{t("done.ok")}</L>
    </main>
  );
}
