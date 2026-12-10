"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./AppProvider";

/**
 * Globálne správanie appky (jeden klientsky komponent namiesto desiatok malých):
 *  - logovanie klikov testovača (data-track, odkazy, tlačidlá) → /api/track
 *  - data-soon: funkcia mimo MVP → toast + „mŕtvy klik“ do logu
 *  - data-href: klikateľné časti vnútri karty
 *  - data-confirm: potvrdzovacie okno pred odoslaním formulára
 *  - flash správa z cookie zp_flash → toast
 *  - zoom mapy, select s navigáciou
 */
export function Behaviors() {
  const { t, log } = useApp();
  const soonMsg = t("soon");
  const cancelLabel = t("back");
  const router = useRouter();
  const pathname = usePathname();
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ title: string; text: string; ok: string; form: HTMLFormElement } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmed = useRef<WeakSet<HTMLFormElement>>(new WeakSet());
  const zoom = useRef(1);

  const show = (msg: string) => {
    setToast(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  };

  const logRef = useRef(log);
  logRef.current = log;
  const track = (type: "click" | "dead_click", name: string, text = "") => {
    logRef.current(type, name, text ? { text: text.slice(0, 80) } : undefined);
  };

  // toasty z appky (window event „zp-toast“)
  useEffect(() => {
    const on = (e: Event) => show((e as CustomEvent<string>).detail);
    window.addEventListener("zp-toast", on);
    return () => window.removeEventListener("zp-toast", on);
  }, []);

  useEffect(() => {
    zoom.current = 1;
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const soon = target.closest<HTMLElement>("[data-soon]");
      if (soon) {
        e.preventDefault();
        show(soon.dataset.soonMsg || soonMsg);
        track("dead_click", soon.dataset.soon || "", soon.textContent?.trim().slice(0, 60));
        return;
      }

      const inner = target.closest<HTMLElement>("[data-href]");
      if (inner) {
        e.preventDefault();
        track("click", inner.dataset.track || "card:" + inner.dataset.href, inner.textContent?.trim().slice(0, 60));
        router.push(inner.dataset.href!);
        return;
      }

      const eye = target.closest<HTMLElement>("[data-toggle-pass]");
      if (eye) {
        const inp = document.getElementById(eye.dataset.togglePass!) as HTMLInputElement | null;
        if (inp) inp.type = inp.type === "password" ? "text" : "password";
      }

      const z = target.closest<HTMLElement>("[data-zoom]");
      if (z) {
        const el = document.getElementById("map-inner");
        zoom.current = Math.min(2.2, Math.max(1, zoom.current + Number(z.dataset.zoom) * 0.4));
        if (el) el.style.transform = `scale(${zoom.current})`;
      }

      const el = target.closest<HTMLElement>("[data-track], a, button");
      if (el && !el.closest(".sheet--confirm")) {
        const name = el.dataset.track || el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40) || el.tagName;
        track("click", name, el.textContent?.trim().slice(0, 60));
      }
    };

    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (form.dataset.confirm && !confirmed.current.has(form)) {
        e.preventDefault();
        e.stopPropagation();
        setSheet({ title: form.dataset.confirmTitle || "", text: form.dataset.confirm, ok: form.dataset.confirmOk || "OK", form });
      }
    };

    const onChange = (e: Event) => {
      const sel = (e.target as HTMLElement).closest<HTMLSelectElement>("select[data-nav]");
      if (sel) {
        track("click", (sel.dataset.track || "select") + ":" + sel.value);
        router.push(sel.dataset.nav + sel.value);
      }
    };

    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("change", onChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soonMsg]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(null);
    document.addEventListener("keydown", onKey);
    document.getElementById("sheet-ok")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  const okSheet = () => {
    if (!sheet) return;
    track("click", "confirm:ok", sheet.title);
    confirmed.current.add(sheet.form);
    const f = sheet.form;
    setSheet(null);
    f.requestSubmit();
    setTimeout(() => confirmed.current.delete(f), 1500);
  };

  const cancelSheet = () => {
    track("click", "confirm:cancel", sheet?.title);
    setSheet(null);
  };

  return (
    <>
      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
      <div className={`sheet-bg ${sheet ? "show" : ""}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(e) => e.target === e.currentTarget && cancelSheet()}>
        {sheet && (
          <div className="sheet sheet--confirm">
            <p className="t-heading" id="sheet-title">{sheet.title}</p>
            <p className="t-body muted">{sheet.text}</p>
            <button className="btn btn--dark" id="sheet-ok" type="button" onClick={okSheet}>{sheet.ok}</button>
            <button className="btn btn--ghost" type="button" onClick={cancelSheet}>{cancelLabel}</button>
          </div>
        )}
      </div>
    </>
  );
}
