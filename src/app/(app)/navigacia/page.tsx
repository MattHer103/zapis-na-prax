"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { CampusMap } from "@/components/CampusMap";
import { Confetti } from "@/components/Confetti";
import { Icon } from "@/components/Icon";
import { L } from "@/components/ui";
import { PRACTICES } from "@/lib/data";
import {
  DESTS, M_PER_PX, SIM_SPEED, WALK, compass, isDest, niceM, pointAt, routeLenPx, routeMeters, turnAt, walkMin, type DestKey, type Pt, type Turn,
} from "@/lib/nav";

type Phase = "preview" | "nav" | "arrived";
const TURN_ICON: Record<Turn, string> = { right: "turnR", left: "turnL", straight: "straight", dest: "flag" };

export default function Navigation() {
  const qd = useSearchParams().get("ciel");
  const dest: DestKey = isDest(qd) ? qd : "male";
  const { t, log, lang } = useApp();
  const router = useRouter();

  const d = DESTS[dest];
  const route = d.route;
  const len = routeLenPx(route);
  const place = t(`practice.${dest}`);
  const pav = t("pavilion", { n: PRACTICES[dest].pavilion });

  const [phase, setPhase] = useState<Phase>("preview");
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [overview, setOverview] = useState(false);
  const [sound, setSound] = useState(true);
  const [now, setNow] = useState(() => new Date());

  const prog = useRef(0);
  const spoken = useRef(new Set<string>());
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const say = useCallback(
    (key: string, text: string) => {
      if (spoken.current.has(key)) return;
      spoken.current.add(key);
      try {
        navigator.vibrate?.(40);
      } catch {}
      if (!soundRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "en" ? "en-GB" : "sk-SK";
      u.rate = 1.02;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    },
    [lang],
  );

  const turnText = useCallback(
    (tr: Turn) => (tr === "dest" ? t("nav.dest", { place: pav }) : t(`nav.${tr}`)),
    [t, pav],
  );

  // hodiny pre „príchod 21:52“
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // simulácia chôdze
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      prog.current = Math.min(len, prog.current + (SIM_SPEED / M_PER_PX) * dt);
      setProgress(prog.current);
      if (prog.current >= len) {
        setRunning(false);
        setPhase("arrived");
        log("action", "navigacia_ciel", { ciel: dest });
        say("arrived", `${t("nav.arrived")}. ${place}, ${pav}.`);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, len, dest, log, say, t, place, pav]);

  const here = pointAt(route, progress);
  const turn = turnAt(route, here.seg);
  const nextTurn = here.seg + 1 < route.length - 1 ? turnAt(route, here.seg + 1) : null;
  const toTurnM = niceM(here.toVertex * M_PER_PX);
  const remM = Math.max(0, (len - progress) * M_PER_PX);
  const remMin = Math.max(1, Math.ceil(remM / WALK / 60));
  const eta = new Date(now.getTime() + remMin * 60000).toLocaleTimeString(lang === "en" ? "en-GB" : "sk-SK", { hour: "2-digit", minute: "2-digit" });
  const totalM = routeMeters(route);

  // hlasové pokyny: začiatok úseku + 20 m pred manévrom
  useEffect(() => {
    if (phase !== "nav") return;
    if (here.toVertex * M_PER_PX > 22 && !spoken.current.has(`seg${here.seg}`)) {
      const first = here.seg === 0 ? t("nav.head", { dir: t(`dir.${compass(route)}`) }) + ". " : "";
      say(`seg${here.seg}`, `${first}${t("nav.in", { n: toTurnM })} ${turnText(turn).toLowerCase()}`);
    }
    if (here.toVertex * M_PER_PX <= 20 && turn !== "straight") say(`near${here.seg}`, turnText(turn));
  }, [phase, here.seg, here.toVertex, turn, toTurnM, route, say, t, turnText]);

  const start = () => {
    spoken.current.clear();
    prog.current = 0;
    setProgress(0);
    setOverview(false);
    setPhase("nav");
    setRunning(true);
    log("action", "navigacia_start", { ciel: dest });
  };

  const end = () => {
    window.speechSynthesis?.cancel();
    log("action", "navigacia_ukoncena", { ciel: dest, prejdene: Math.round((progress / len) * 100) + " %" });
    router.push(`/pracoviska?ciel=${dest}`);
  };

  // zastaviť hlas pri odchode
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const [sx, sy] = route[0];
  const xs = route.map((p) => p[0]);
  const ys = route.map((p) => p[1]);
  const mid: Pt = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 0.7, 60);
  const fitZoom = Math.min(2.6, Math.max(1.2, 230 / span));

  const following = phase === "nav" && !overview;
  const camCenter: Pt = following ? here.p : phase === "arrived" ? d.pin : mid;
  const camZoom = following ? 3 : phase === "arrived" ? 2.6 : fitZoom;

  return (
    <main className="navp">
      <CampusMap
        dest={dest}
        mode="nav"
        progress={progress}
        zoom={camZoom}
        center={camCenter}
        anchorY={following ? 0.62 : phase === "preview" ? 0.42 : 0.4}
        height="fill"
        animate={!following}
      />

      {/* horná karta */}
      {phase === "preview" && (
        <div className="navp__top navp__card navp__card--light">
          <L href={`/pracoviska?ciel=${dest}`} className="icon-btn icon-btn--sm" aria-label={t("back")} data-track="navigacia:spat"><Icon name="arrowL" size={18} /></L>
          <div className="navp__fromto">
            <p><span className="dot dot--me" />{t("nav.from")}</p>
            <p><span className="dot dot--to" />{t("nav.to", { place: `${place} · ${pav}` })}</p>
          </div>
        </div>
      )}
      {phase === "nav" && (
        <div className="navp__top">
          <div className="navp__card navp__card--dark" aria-live="polite">
            <span className="navp__turn" key={`ico${here.seg}`}><Icon name={TURN_ICON[turn]} size={34} /></span>
            <div style={{ minWidth: 0 }} className="navp__step" key={`txt${here.seg}`}>
              <div>
                <p className="navp__dist">{t("nav.m", { n: toTurnM })}</p>
                <p className="navp__instr">{progress < 3 ? t("nav.head", { dir: t(`dir.${compass(route)}`) }) : turnText(turn)}</p>
              </div>
            </div>
          </div>
          {nextTurn && turn !== "dest" && (
            <div className="navp__then" key={`then${here.seg}`}><Icon name={TURN_ICON[nextTurn]} size={16} />{t("nav.then", { s: turnText(nextTurn) })}</div>
          )}
        </div>
      )}

      {/* ovládanie mapy */}
      {phase === "nav" && (
        <div className="navp__side">
          <button type="button" className="navp__fab" aria-label={sound ? t("nav.sound_on") : t("nav.sound_off")} aria-pressed={sound} data-track={`navigacia:zvuk_${sound ? "vyp" : "zap"}`}
            onClick={() => { setSound((s) => !s); if (sound) window.speechSynthesis?.cancel(); }}>
            <Icon name={sound ? "vol" : "volOff"} size={20} />
          </button>
          <button type="button" className={`navp__fab ${overview ? "navp__fab--on" : ""}`} aria-label={overview ? t("nav.follow") : t("nav.overview")} aria-pressed={overview} data-track="navigacia:prehlad"
            onClick={() => setOverview((o) => !o)}>
            <Icon name={overview ? "locate" : "route"} size={20} />
          </button>
        </div>
      )}
      {phase === "nav" && <span className="navp__gps"><i />{t("nav.gps")}</span>}

      {/* spodný panel */}
      {phase === "preview" && (
        <div className="navp__bottom">
          <div className="row-between">
            <div>
              <p className="navp__big">{t("nav.min", { n: walkMin(totalM) })} <span className="t-body muted">· {t("nav.m", { n: totalM })}</span></p>
              <p className="t-cap muted" style={{ display: "flex", alignItems: "center", gap: 4 }}><Icon name="walk" size={14} /> {t("nav.walk")} · {t("nav.arrive", { t: new Date(now.getTime() + walkMin(totalM) * 60000).toLocaleTimeString(lang === "en" ? "en-GB" : "sk-SK", { hour: "2-digit", minute: "2-digit" }) })}</p>
            </div>
          </div>
          <ol className="navp__steps">
            <li><Icon name="straight" size={16} />{t("nav.head", { dir: t(`dir.${compass(route)}`) })}<span>{niceM(Math.hypot(route[1][0] - sx, route[1][1] - sy) * M_PER_PX)} m</span></li>
            {route.slice(1, -1).map((_, i) => {
              const tr = turnAt(route, i);
              const seg = Math.hypot(route[i + 2][0] - route[i + 1][0], route[i + 2][1] - route[i + 1][1]) * M_PER_PX;
              return <li key={i}><Icon name={TURN_ICON[tr]} size={16} />{turnText(tr)}<span>{niceM(seg)} m</span></li>;
            })}
            <li><Icon name="flag" size={16} />{t("nav.dest", { place: pav })}</li>
          </ol>
          <button type="button" className="btn btn--lime" onClick={start} data-track="navigacia:start"><Icon name="nav" size={16} />{t("nav.start")}</button>
        </div>
      )}

      {phase === "nav" && (
        <div className="navp__bottom navp__bottom--row">
          <button type="button" className="navp__round" onClick={end} aria-label={t("nav.end")} data-track="navigacia:ukoncit"><Icon name="x" size={20} /></button>
          <div className="navp__eta">
            <p className="navp__big">{t("nav.min", { n: remMin })}</p>
            <p className="t-cap muted">{t("nav.m", { n: niceM(remM) })} · {t("nav.arrive", { t: eta })}</p>
          </div>
          <button type="button" className="navp__round navp__round--dark" onClick={() => { setRunning((r) => !r); log("action", running ? "navigacia_pauza" : "navigacia_pokracuj"); }}
            aria-label={running ? t("nav.pause") : t("nav.resume")} data-track={running ? "navigacia:pauza" : "navigacia:pokracuj"}>
            <Icon name={running ? "pause" : "play"} size={20} />
          </button>
        </div>
      )}

      {phase === "arrived" && (
        <div className="navp__bottom navp__arrived" role="status">
          <Confetti origin={[0.5, 0.55]} count={36} />
          <span className="big-ok big-ok--lime"><Icon name="flag" size={26} /></span>
          <p className="t-heading" style={{ textAlign: "center" }}>{t("nav.arrived")}</p>
          <p className="t-bm" style={{ textAlign: "center" }}>{t("nav.arrived_sub", { place, pav })}</p>
          <p className="t-cap muted" style={{ textAlign: "center" }}>{t("nav.entrance")}</p>
          <L className="btn btn--dark" href={dest === "male" ? "/termin" : `/pracoviska?ciel=${dest}`} data-track="navigacia:hotovo">{t("done")}</L>
          <button type="button" className="btn btn--ghost" onClick={start} data-track="navigacia:znova">{t("nav.again")}</button>
        </div>
      )}
    </main>
  );
}
