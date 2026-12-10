"use client";

import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { ActionForm, HBtn, HeaderBar, L } from "@/components/ui";
import { HOME_TERM, TERMS, term } from "@/lib/data";
import { swapOffers, swapsOf, type Swap } from "@/lib/state";

const TAG: Record<Swap["status"], [string, string]> = {
  pending: ["tag--wait", "req.waiting"],
  accepted: ["tag--done", "req.accepted"],
  rejected: ["tag--warn", "req.rejected"],
  cancelled: ["tag--muted", "req.cancelled"],
};

export default function Requests() {
  const { state: tester, t, f, term: own, a } = useApp();
  const ui = useSheets();
  const sent = swapsOf(tester, "sent");
  const received = swapsOf(tester, "received");
  const mine = f.range(own.start, own.end);

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="arrowL" label={t("back")} href="/vymena" />} title={t("swap.title")} right={<HBtn icon="dots" label={t("a11y.more")} track="vymena:menu" onClick={() => ui.more([
          { icon: "repeat", label: t("more.swap"), track: "vymena:menu_ponuky", onClick: () => ui.go("/vymena") },
          { icon: "reset", label: t("more.refresh"), track: "vymena:menu_obnovit", onClick: ui.refresh },
          { icon: "help", label: t("more.help"), track: "vymena:menu_help", onClick: () => ui.help("swap") },
        ], "vymena")} />} />

      <div className="chips">
        <L className="chip" href="/vymena" data-track="ziadosti:cip_ponuky">{t("swap.offers", { n: swapOffers(tester).length })}</L>
        <span className="chip chip--on" aria-current="page">{t("swap.my")}</span>
      </div>

      <p className="section-label">{t("req.sent")}</p>
      {sent.length === 0 && <div className="empty">{t("req.sent_empty")}</div>}
      {sent.map((s) => {
        const o = term(s.term_key);
        const [big, rest] = f.rangeSplit(o.start, o.end);
        const [cls, lbl] = TAG[s.status];
        return (
          <div key={s.id} className="offer">
            <p className="t-xl offer__num">{big}</p>
            <div className="offer__body">
              <p className="t-label">{rest}</p>
              <p className="t-cap muted">{t("req.sent_sub", { g: o.group })}</p>
              <span className={`tag ${cls}`}>{t(lbl)}</span>
            </div>
            {s.status === "pending" && (
              <ActionForm run={() => a.cancelSwap(s.id)} confirm={{ title: t("sent.cancel"), text: t("sent.cancel_q"), ok: t("sent.cancel_yes") }}>
                <button className="pill pill--line" type="submit" data-track="ziadosti:zrusit">{t("req.cancel")}</button>
              </ActionForm>
            )}
          </div>
        );
      })}

      <p className="section-label">{t("req.received")}</p>
      {received.length === 0 && <div className="empty">{t("req.received_empty")}</div>}
      {received.map((r) => {
        const o = term(r.term_key);
        const [big, rest] = f.rangeSplit(o.start, o.end);
        const [cls, lbl] = TAG[r.status];
        const theirs = r.status === "accepted" ? f.range(TERMS[HOME_TERM].start, TERMS[HOME_TERM].end) : mine;
        return (
          <div key={r.id} className="offer">
            <p className="t-xl offer__num" style={{ color: "var(--text-2)" }}>{big}</p>
            <div className="offer__body">
              <p className="t-label">{rest}</p>
              <p className="t-cap muted">{t("req.received_sub", { g: o.group, range: theirs })}</p>
              {r.status === "pending" ? (
                <span className={`tag ${o.collision ? "tag--warn" : ""}`}>{t(o.collision ? "swap.collision" : "swap.no_collision")}</span>
              ) : (
                <span className={`tag ${cls}`}>{t(lbl)}</span>
              )}
            </div>
            {r.status === "pending" && (
              <div className="offer__actions">
                <ActionForm run={() => a.respondReceived(r.id, true)} confirm={{ title: t("req.accept_title", { range: f.range(o.start, o.end) }), text: o.collision ? t("req.accept_collision") : t("req.accept_q"), ok: t("req.accept") }}>
                  <button className="pill pill--dark" type="submit" data-track="ziadosti:prijat">{t("req.accept")}</button>
                </ActionForm>
                <ActionForm run={() => a.respondReceived(r.id, false)}>
                  <button className="pill pill--line" type="submit" data-track="ziadosti:odmietnut">{t("req.reject")}</button>
                </ActionForm>
              </div>
            )}
          </div>
        );
      })}

      <ActionForm run={a.publishOffer}>
        <button className="btn btn--dark" type="submit" data-track="ziadosti:ponuknut_termin" disabled={!!tester.offer_published_at}>
          {tester.offer_published_at ? t("req.published") : t("req.publish")}
        </button>
      </ActionForm>
      <p className="t-cap muted">{t("req.footnote")}</p>
    </main>
  );
}
