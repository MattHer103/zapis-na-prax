"use client";

import { useEffect, useState } from "react";

const COLORS = ["#ffd83d", "#15235a", "#c5d1ea", "#ffd83d", "#e8684a", "#ffffff"];

/** Krátky výbuch konfiet (len pri vzácnych udalostiach). Pri „obmedziť pohyb“ sa nezobrazí. */
export function Confetti({ origin = [0.5, 0.35], count = 46 }: { origin?: [number, number]; count?: number }) {
  const [pieces, setPieces] = useState<React.CSSProperties[] | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const arr = Array.from({ length: count }, (_, i) => {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const v = 120 + Math.random() * 170;
      return {
        ["--x0" as string]: `${origin[0] * 100}%`,
        ["--y0" as string]: `${origin[1] * 100}%`,
        ["--dx" as string]: `${Math.cos(a) * v}px`,
        ["--dy" as string]: `${Math.sin(a) * v * 0.7 + 260 + Math.random() * 160}px`,
        ["--r" as string]: `${(Math.random() - 0.5) * 900}deg`,
        ["--w" as string]: `${6 + Math.random() * 6}px`,
        ["--h" as string]: `${8 + Math.random() * 10}px`,
        ["--c" as string]: COLORS[i % COLORS.length],
        ["--d" as string]: `${1300 + Math.random() * 900}ms`,
        ["--dl" as string]: `${Math.random() * 120}ms`,
      } as React.CSSProperties;
    });
    setPieces(arr);
    const id = setTimeout(() => setPieces(null), 2600);
    return () => clearTimeout(id);
  }, [count, origin]);
  if (!pieces) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((st, i) => <i key={i} style={{ ...st, boxShadow: st["--c" as keyof typeof st] === "#ffffff" ? "0 0 0 1px #dce1ec" : undefined }} />)}
    </div>
  );
}

/** Číslo, ktoré „dobehne“ k hodnote – len pri prvom zobrazení v relácii. */
export function useCountUp(target: number, key: string, ms = 900) {
  const [v, setV] = useState(target);
  useEffect(() => {
    let done = false;
    try {
      done = sessionStorage.getItem("zp_cu_" + key) === "1";
      sessionStorage.setItem("zp_cu_" + key, "1");
    } catch {}
    if (done || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now() + 150;
    const tick = (ts: number) => {
      const k = Math.min(1, Math.max(0, (ts - t0) / ms));
      const e = 1 - Math.pow(1 - k, 4);
      setV(Math.round(target * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setV(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, key, ms]);
  return v;
}
