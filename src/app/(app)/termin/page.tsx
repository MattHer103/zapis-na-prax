"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { Icon } from "@/components/Icon";
import { ActionForm, HBtn, HeaderBar, IcsButton, L } from "@/components/ui";
import { CONFIRM_DEADLINE, isTermKey, term as getTerm } from "@/lib/data";
import { pendingSent } from "@/lib/state";
import { parse } from "@/lib/format";

export default function Detail() {
  const qt = useSearchParams().get("t");
  const router = useRouter();
  const ctx = useApp();
  const { state: tester, t, f, a } = ctx;
  const ui = useSheets();
  const tm = qt && isTermKey(qt) ? getTerm(qt) : ctx.term;
  const isOwn = tm.key === tester.term_key;
  const confirmed = isOwn && !!tester.confirmed_at;
  const pending = pendingSent(tester);
  const s = parse(tm.start), e = parse(tm.end);
  const back = isOwn ? "/" : "/vymena";

  return (
    <main className="content content--gap14">
      <HeaderBar left={<HBtn icon="x" label={t("a11y.close")} href={back} />} title={t("detail.title")} right={<HBtn icon="dots" label={t("a11y.more")} track="detail:menu" onClick={() => ui.more([
          { icon: "calendar", label: t("more.ics"), track: "detail:menu_ics", onClick: ui.ics },
          { icon: "nav", label: t("more.nav"), track: "detail:menu_nav", onClick: () => ui.go("/navigacia?ciel=male") },
          { icon: "share", label: t("more.share"), track: "detail:menu_share", onClick: ui.share },
          { icon: "help", label: t("more.help"), track: "detail:menu_help", onClick: () => ui.help("terms") },
        ], "detail")} />} />

      <div className="chips">
        <span className="chip chip--on">{t("detail.clinical")}</span>
        <span className="chip">{t("group", { g: tm.group })}</span>
        {confirmed && <span className="tag tag--done">{t("stat.confirmed")}</span>}
      </div>

      <h1 className="t-h1">{t("practice.male")}</h1>

      <div className="date-card">
        <p className="t-xl nowrap">{s.getUTCDate()} – {e.getUTCDate()}</p>
        <div className="date-card__side">
          <p className="t-label">{f.monthTitle(s)}</p>
          <p className="t-cap muted">{f.dayShort(s)} – {f.dayShort(e)}</p>
        </div>
      </div>

      <div className="rows">
        <div className="divider" />
        <div className="kv"><span className="kv__k">{t("detail.time")}</span><span className="kv__v">7:30 – 14:00</span></div>
        <div className="divider" />
        <L className="kv" href="/pracoviska" data-track="detail:miesto"><span className="kv__k">{t("detail.place")}</span><span className="kv__v">{t("pavilion", { n: 12 })}</span><Icon name="arrowR" size={16} /></L>
        <div className="divider" />
        <div className="kv"><span className="kv__k">{t("detail.capacity")}</span><span className="kv__v">{isOwn ? "4 / 6" : "5 / 6"}</span></div>
        {isOwn && !confirmed && (
          <>
            <div className="divider" />
            <div className="kv"><span className="kv__k">{t("stat.confirm_by")}</span><span className="kv__v">{f.date(CONFIRM_DEADLINE, true)}</span></div>
          </>
        )}
      </div>

      {tm.collision ? (
        <div className="info" style={{ background: "#fde2da" }}><Icon name="alert" size={16} /><p>{t("detail.collision")}</p></div>
      ) : (
        <div className="surface p16" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <p className="t-label">{t("detail.why")}</p>
          <p className="t-body muted">{t("detail.why_text", { g: tm.group })}</p>
        </div>
      )}

      {isOwn && !confirmed && (
        <div className="info"><Icon name="info" size={16} /><p>{t("detail.deadline_info", { date: f.date(CONFIRM_DEADLINE) })}</p></div>
      )}

      <div style={{ height: 4 }} />

      {isOwn ? (
        <>
          {confirmed ? (
            <IcsButton className="btn btn--dark" track="detail:ics" />
          ) : (
            <ActionForm run={() => { a.confirm(); router.push("/zapisane/"); }}>
              <button className="btn btn--lime" type="submit" data-track="detail:potvrdit_zapis">{t("detail.confirm")}</button>
            </ActionForm>
          )}
          <L className="btn btn--ghost" href="/vymena" data-track="detail:vymenit_termin">{t("detail.swap")}</L>
        </>
      ) : (
        <>
          <ActionForm run={() => router.push(`/vymena/ziadost/?id=${a.requestSwap(tm.key)}`)} confirm={tm.collision ? { title: t("swap.confirm_title"), text: t("swap.confirm_collision"), ok: t("swap.send") } : undefined}>
            <button className="btn btn--dark" type="submit" data-track="detail:poziadat_o_vymenu" disabled={pending?.term_key === tm.key}>{t("swap.request")}</button>
          </ActionForm>
          <L className="btn btn--ghost" href="/vymena" data-track="detail:spat">{t("back")}</L>
        </>
      )}
    </main>
  );
}
