"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { asset } from "@/lib/asset";
import { DESTS, START, pointAt, routeLenPx, type DestKey, type Pt } from "@/lib/nav";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

const MW = 354;
const MH = 330;

type Props = {
  dest: DestKey;
  /** „preview“ = bodkovaná trasa (Pracoviská), „nav“ = navigácia s prejdenou časťou */
  mode: "preview" | "nav";
  /** prejdená vzdialenosť po trase v px mapy (len nav) */
  progress?: number;
  /** kamera: priblíženie (1 = celá šírka mapy) a bod v strede; bez center = celá mapa */
  zoom?: number;
  center?: Pt | null;
  /** zvislá poloha stredu kamery v okne (0–1), v navigácii nižšie, aby bolo vidno dopredu */
  anchorY?: number;
  height?: number | "fill";
  animate?: boolean;
  bubble?: string;
  children?: ReactNode;
  onPin?: () => void;
};

export function CampusMap({ dest, mode, progress = 0, zoom = 1, center = null, anchorY = 0.5, height, animate = true, bubble, children, onPin }: Props) {
  const { t } = useApp();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: MW, h: MH });

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const s0 = size.w / MW;
  const s = s0 * zoom;
  const H = height === "fill" ? size.h : (height ?? MH * s0);
  let tx: number, ty: number;
  if (center) {
    tx = size.w / 2 - center[0] * s;
    ty = H * anchorY - center[1] * s;
  } else {
    tx = size.w / 2 - (MW / 2) * s;
    ty = H / 2 - (MH / 2) * s;
  }
  if (mode === "preview") {
    tx = Math.min(0, Math.max(size.w - MW * s, tx));
    ty = Math.min(0, Math.max(H - MH * s, ty));
  }
  const inv = 1 / zoom;

  const d = DESTS[dest];
  const route = d.route;
  const len = routeLenPx(route);
  const here = mode === "nav" ? pointAt(route, progress) : null;
  const done: Pt[] = here ? [...route.slice(0, here.seg + 1), here.p] : [];
  const left: Pt[] = here ? [here.p, ...route.slice(here.seg + 1)] : route;
  const pts = (a: Pt[]) => a.map((p) => p.join(",")).join(" ");
  const me = here ? here.p : START;
  const arrived = mode === "nav" && progress >= len - 0.5;

  const lbl = (x: number, y: number, text: string, cls = "") => (
    <span className={`map__lbl ${cls}`} style={{ left: x, top: y }}>{text}</span>
  );

  return (
    <div ref={wrap} className={`cmap cmap--${mode}`} style={{ height: height === "fill" ? "100%" : H, ["--inv" as string]: inv }}>
      <div className="cmap__inner" style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, transition: animate ? "transform .45s cubic-bezier(.2,.8,.2,1)" : "none" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/img/mapa.svg")} alt="" width={MW} height={MH} draggable={false} />
        <svg className="cmap__route" width={MW} height={MH} viewBox={`0 0 ${MW} ${MH}`} aria-hidden="true">
          {mode === "preview" ? (
            <polyline key={dest} points={pts(route)} fill="none" stroke="#15235a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 7" vectorEffect="non-scaling-stroke" />
          ) : (
            <>
              <polyline points={pts(route)} fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {done.length > 1 && <polyline points={pts(done)} fill="none" stroke="#b9c3dc" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
              {!arrived && <polyline points={pts(left)} fill="none" stroke="#15235a" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
            </>
          )}
        </svg>
        {lbl(250, 6, "Komenského", "map__street")}
        {lbl(96, 108, t("practice.male"), dest === "male" ? "map__lbl--main" : "")}
        {lbl(262, 58, t("practice.kone"), dest === "kone" ? "map__lbl--main" : "")}
        {lbl(230, 118, t("places.rectorate"))}
        {lbl(96, 186, t("practice.prezuvavce"), dest === "prezuvavce" ? "map__lbl--main" : "")}
        {lbl(96, 244, t("practice.osipane"), dest === "osipane" ? "map__lbl--main" : "")}
        {lbl(230, 184, t("places.exotics"))}
        {lbl(300, 232, t("places.park"))}
        {lbl(28, 80, "P", "map__p")}
        {lbl(4, 126, t("places.gate"))}

        <button key={`pin-${dest}`} type="button" className="cmap__pin" style={{ left: d.pin[0], top: d.pin[1] }} onClick={onPin} aria-label={t(`practice.${dest}`)} data-track={`mapa:pin_${dest}`}>
          <Icon name={dest === "male" ? "pes" : dest === "kone" ? "kon" : dest === "prezuvavce" ? "krava" : "prasa"} size={18} />
        </button>
        {bubble && (
          <span key={`b-${dest}`} className={`cmap__bubble ${d.pin[0] > 230 ? "cmap__bubble--left" : ""}`} style={{ left: d.pin[0], top: d.pin[1] }}>
            <Icon name="walk" size={14} />{bubble}
          </span>
        )}
        <span
          className={`cmap__me ${mode === "nav" ? "cmap__me--nav" : ""}`}
          style={{ left: me[0], top: me[1], ["--hd" as string]: `${here?.heading ?? 0}deg` }}
          aria-label={t("places.you")}
        >
          {mode === "nav" && <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 2 18.5 19 11 15 3.5 19Z" fill="#ffd83d" stroke="#15235a" strokeWidth="1.6" strokeLinejoin="round" /></svg>}
        </span>
      </div>
      {children}
    </div>
  );
}

/** Plynulé priblíženie pre tlačidlá +/− a „moja poloha“. */
export function useMapCamera(initial = 1) {
  const [zoom, setZoom] = useState(initial);
  const [center, setCenter] = useState<Pt | null>(null);
  const [locating, setLocating] = useState(false);
  useEffect(() => {
    if (!locating) return;
    const id = setTimeout(() => setLocating(false), 1200);
    return () => clearTimeout(id);
  }, [locating]);
  return { zoom, setZoom, center, setCenter, locating, setLocating };
}
