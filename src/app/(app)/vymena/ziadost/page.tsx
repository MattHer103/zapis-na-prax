"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { ActionForm, L } from "@/components/ui";
import { HOME_TERM, SWAP_REPLY_DEADLINE, term } from "@/lib/data";

export default function SwapSent() {
  const id = Number(useSearchParams().get("id"));
  const router = useRouter();
  const ctx = useApp();
  const { state: tester, t, f, a } = ctx;
  const swap = tester.swaps.find((s) => s.id === id && s.direction === "sent");
  useEffect(() => {
    if (!swap) router.replace("/vymena/");
  }, [swap, router]);
  if (!swap) return null;
  const other = term(swap.term_key);
  const own = swap.status === "accepted" ? term(HOME_TERM) : ctx.term;
  const st = swap.status;

  return (
    <main className="content content--gap16">
      <div className="spacer" />
      {st === "accepted" ? (
        <>
          <div className="success pop" aria-hidden="true"><Icon name="check" size={36} /></div>
          <h1 className="t-h0">{t("sent.accepted_title")}</h1>
          <p className="t-body muted">{t("sent.accepted_text", { g: other.group, range: f.range(other.start, other.end) })}</p>
        </>
      ) : st === "pending" ? (
        <>
          <div className="success success--wait pop" aria-hidden="true"><Icon name="hourglass" size={36} /></div>
          <h1 className="t-h0">{t("sent.title")}</h1>
          <p className="t-body muted">{t("sent.text", { g: other.group, date: f.date(SWAP_REPLY_DEADLINE) })}</p>
        </>
      ) : (
        <>
          <div className="success success--wait pop" aria-hidden="true"><Icon name="x" size={36} /></div>
          <h1 className="t-h0">{t(st === "rejected" ? "sent.rejected_title" : "sent.cancelled_title")}</h1>
          <p className="t-body muted">{t("sent.still_valid_long", { range: f.range(own.start, own.end) })}</p>
        </>
      )}

      <div className="surface kv-box">
        {st === "accepted" ? (
          <>
            <div className="kv"><span className="kv__k">{t("sent.new_term")}</span><span className="kv__v">{f.range(other.start, other.end)}</span></div>
            <div className="divider" />
            <div className="kv"><span className="kv__k">{t("detail.place")}</span><span className="kv__v">{t("pavilion", { n: 12 })}</span></div>
          </>
        ) : (
          <>
            <div className="kv"><span className="kv__k">{t("sent.now")}</span><span className="kv__v">{f.range(own.start, own.end)}</span></div>
            <div className="divider" />
            <div className="kv"><span className="kv__k">{t("sent.after")}</span><span className="kv__v">{f.range(other.start, other.end)}</span></div>
            {st === "pending" && (
              <>
                <div className="divider" />
                <div className="kv"><span className="kv__k">{t("sent.reply_by")}</span><span className="kv__v">{f.date(SWAP_REPLY_DEADLINE, true)}</span></div>
              </>
            )}
          </>
        )}
      </div>
      {st === "pending" && <p className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>{t("sent.still_valid")}</p>}

      <div className="spacer" />
      <L className="btn btn--dark" href="/" data-track="ziadost:hotovo">{t("done.ok")}</L>
      {st === "pending" ? (
        <ActionForm run={() => a.cancelSwap(swap.id)} confirm={{ title: t("sent.cancel"), text: t("sent.cancel_q"), ok: t("sent.cancel_yes") }}>
          <button className="btn btn--ghost" type="submit" data-track="ziadost:zrusit">{t("sent.cancel")}</button>
        </ActionForm>
      ) : (
        <L className="btn btn--ghost" href="/vymena/ziadosti" data-track="ziadost:moje_ziadosti">{t("swap.my")}</L>
      )}
    </main>
  );
}
