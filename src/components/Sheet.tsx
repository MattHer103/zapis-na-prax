"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

type Render = (close: () => void) => ReactNode;
type Opts = { title?: string; tall?: boolean; name?: string };
type SheetApi = { open: (render: Render, opts?: Opts) => void; close: () => void; push: (title: string, body: string) => void };

const SheetCtx = createContext<SheetApi | null>(null);

export function useSheet() {
  const c = useContext(SheetCtx);
  if (!c) throw new Error("useSheet mimo SheetProvider");
  return c;
}

/** Spodné okná (sheet) + falošná push notifikácia zhora. */
export function SheetProvider({ children }: { children: ReactNode }) {
  const closeLabel = useApp().t("close");
  const [cur, setCur] = useState<{ render: Render; opts: Opts } | null>(null);
  const [closing, setClosing] = useState(false);
  const sheetEl = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y0: number; t0: number; dy: number; id: number } | null>(null);
  const [banner, setBanner] = useState<{ title: string; body: string; id: number } | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** zatvorenie s animáciou (rýchlejšie ako otvorenie) */
  const close = useCallback(() => {
    setClosing(true);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setCur(null);
      setClosing(false);
    }, 220);
  }, []);
  const open = useCallback((render: Render, opts: Opts = {}) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setClosing(false);
    setCur({ render, opts });
  }, []);

  // potiahnutie nadol zavrie okno – stačí aj rýchly švih (rýchlosť), nielen vzdialenosť
  const onPointerDown = (e: ReactPointerEvent) => {
    if (drag.current) return; // druhý prst ignorujeme
    const el = sheetEl.current;
    const tgt = e.target as HTMLElement;
    if (!el) return;
    if (tgt.closest("input, textarea, button, a, label, .rows, .actions")) {
      if (!tgt.closest(".sheet__grip, .sheet__head")) return;
      if (tgt.closest("button")) return;
    }
    if (el.scrollTop > 0) return;
    drag.current = { y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
    el.classList.remove("settle");
    el.classList.add("dragging");
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = sheetEl.current;
    if (!d || !el || e.pointerId !== d.id) return;
    let dy = e.clientY - d.y0;
    if (dy < 0) dy = -Math.sqrt(-dy) * 2; // nahor len s odporom
    d.dy = dy;
    el.style.transform = `translateY(${dy}px)`;
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = sheetEl.current;
    if (!d || !el || e.pointerId !== d.id) return;
    drag.current = null;
    el.classList.remove("dragging");
    const v = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > 110 || (d.dy > 12 && v > 0.11)) {
      el.style.transform = "";
      close();
    } else {
      el.classList.add("settle");
      el.style.transform = "";
    }
  };
  const push = useCallback((title: string, body: string) => {
    setBanner({ title, body, id: Date.now() });
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    bannerTimer.current = setTimeout(() => setBanner(null), 4500);
  }, []);

  // pri zmene obrazovky okno zavrieť
  useEffect(() => {
    setCur(null);
    setClosing(false);
  }, [pathname]);

  useEffect(() => {
    if (!cur) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cur, close]);

  const api = useMemo(() => ({ open, close, push }), [open, close, push]);

  return (
    <SheetCtx.Provider value={api}>
      {children}
      <div className={`sheet-bg ${cur ? "show" : ""} ${closing ? "closing" : ""}`} onClick={(e) => e.target === e.currentTarget && close()} data-sheet={cur?.opts.name}>
        {cur && (
          <div ref={sheetEl} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className={`sheet ${cur.opts.tall ? "sheet--tall" : ""}`} role="dialog" aria-modal="true" aria-label={cur.opts.title}>
            <span className="sheet__grip" aria-hidden="true" />
            {cur.opts.title && (
              <div className="sheet__head">
                <p className="t-heading">{cur.opts.title}</p>
                <button type="button" className="icon-btn icon-btn--sm icon-btn--white" aria-label={closeLabel} onClick={close} data-track="sheet:zavriet">
                  <Icon name="x" size={18} />
                </button>
              </div>
            )}
            {cur.render(close)}
          </div>
        )}
      </div>
      {banner && (
        <div className="push" key={banner.id} role="status" onClick={() => setBanner(null)}>
          <span className="push__ico"><Icon name="paw" size={16} /></span>
          <span className="push__body">
            <span className="push__title">{banner.title}<em>teraz</em></span>
            <span className="push__text">{banner.body}</span>
          </span>
        </div>
      )}
    </SheetCtx.Provider>
  );
}

export type ActionItem = { icon: string; label: string; onClick: () => void; track: string; danger?: boolean };

/** Zoznam akcií v okne (menu „…“). */
export function ActionList({ items, close }: { items: ActionItem[]; close: () => void }) {
  return (
    <div className="actions">
      {items.map((it) => (
        <button
          key={it.track}
          type="button"
          className={`action ${it.danger ? "action--danger" : ""}`}
          data-track={it.track}
          onClick={() => {
            close();
            it.onClick();
          }}
        >
          <span className="action__ico"><Icon name={it.icon} size={18} /></span>
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  );
}
