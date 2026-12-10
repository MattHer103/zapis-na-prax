"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { useSheets } from "@/components/sheets";
import { ActionForm, HBtn, HeaderBar, L } from "@/components/ui";
import { term } from "@/lib/data";
import { pendingSent, swapOffers, swapsOf } from "@/lib/state";

const FILTERS = ["all", "male", "kone", "prezuvavce", "osipane"] as const;

export default function Swap() {
  const qp = useSearchParams().get("prax") || "";
  const filter = (FILTERS as readonly string[]).includes(qp) ? qp : "male";
  const router = useRouter();
  const { state: tester, t, f, term: own, a } = useApp();
  const ui = useSheets();
  const offers = swapOffers(tester).map(term);
  const pending = pendingSent(tester);
  const received = swapsOf(tester, "received").filter((s) => s.status === "pending").length;
  const back = "/";
  const label = (k: string) => (k === "all" ? t("all") : t(`practice.${k}`));

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="arrowL" label={t("back")} href={back} />} title={t("swap.title")} right={<HBtn icon="dots" label={t("a11y.more")} track="vymena:menu" onClick={() => ui.more([
          { icon: "repeat", label: t("more.requests"), track: "vymena:menu_ziadosti", onClick: () => ui.go("/vymena/ziadosti") },
          { icon: "reset", label: t("more.refresh"), track: "vymena:menu_obnovit", onClick: ui.refresh },
          { icon: "help", label: t("more.help"), track: "vymena:menu_help", onClick: () => ui.help("swap") },
        ], "vymena")} />} />

      <div className="chips">
        <span className="chip chip--on" aria-current="page">{t("swap.offers", { n: offers.length })}</span>
        <L className="chip" href="/vymena/ziadosti" data-track="vymena:cip_moje_ziadosti">{t("swap.my")}{received ? ` · ${received}` : ""}</L>
      </div>

      <div className="filters" role="group" aria-label={t("swap.practice")}>
        <span className="filters__label">{t("swap.practice")}</span>
        {FILTERS.map((k) => (
          <L key={k} className={`filter ${filter === k ? "filter--on" : ""}`} href={`/vymena?prax=${k}`} data-track={`vymena:filter_${k}`}>{label(k)}</L>
        ))}
      </div>

      {filter === "all" || filter === "male" ? (
        <>
          <div className="mine-card">
            <p className="t-cap">{t("swap.you_offer")}</p>
            <div className="row-between" style={{ alignItems: "flex-end" }}>
              <p className="t-big">{t("practice.male")}</p>
              <p className="t-label nowrap">{f.range(own.start, own.end)}</p>
            </div>
          </div>

          <p className="section-label">{t("swap.can_swap")}</p>

          {offers.map((o) => {
            const [big, rest] = f.rangeSplit(o.start, o.end);
            const isPending = pending?.term_key === o.key;
            return (
              <div key={o.key} className="offer">
                <p className="t-xl offer__num" style={o.collision ? { color: "var(--text-2)" } : undefined}>{big}</p>
                <div className="offer__body">
                  <p className="t-label">{rest}</p>
                  <p className="t-cap muted">{t("group", { g: o.group })}</p>
                  {isPending ? <span className="tag tag--wait">{t("swap.waiting")}</span>
                    : o.collision ? <span className="tag tag--warn">{t("swap.collision")}</span>
                    : <span className="tag">{t("swap.no_collision")}</span>}
                </div>
                {isPending ? (
                  <L className="pill pill--line" href={`/vymena/ziadost/?id=${pending!.id}`} data-track="vymena:stav">{t("swap.state")}</L>
                ) : o.collision ? (
                  <L className="pill pill--line" href={`/termin?t=${o.key}`} data-track={`vymena:detail_${o.key}`}>{t("swap.detail")}</L>
                ) : (
                  <ActionForm run={() => router.push(`/vymena/ziadost/?id=${a.requestSwap(o.key)}`)} confirm={pending ? { title: t("swap.replace_title"), text: t("swap.replace_pending"), ok: t("swap.send") } : undefined}>
                    <button className="pill pill--dark" type="submit" data-track={`vymena:vymenit_${o.key}`}>{t("btn.swap")}</button>
                  </ActionForm>
                )}
              </div>
            );
          })}

          <p className="t-cap muted">{t("swap.footnote")}</p>
        </>
      ) : (
        <div className="empty">{t("swap.empty", { p: label(filter) })}</div>
      )}
    </main>
  );
}
