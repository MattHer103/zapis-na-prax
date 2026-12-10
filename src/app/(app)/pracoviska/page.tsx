"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { CampusMap, useMapCamera } from "@/components/CampusMap";
import { useSheets } from "@/components/sheets";
import { DESTS, START, isDest, routeMeters, walkMin, type DestKey, type Pt } from "@/lib/nav";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { HBtn, HeaderBar, L } from "@/components/ui";
import { EXTERNAL, PRACTICES } from "@/lib/data";

const MAPS = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("UVLF, Komenského 73, Košice");

export default function Places() {
  const sp = useSearchParams();
  const chip = sp.get("typ") === "mimo" ? "mimo" : "kliniky";
  const qd = sp.get("ciel");
  const dest: DestKey = isDest(qd) ? qd : "male";
  const { t, f, term, log, toast } = useApp();
  const ui = useSheets();
  const router = useRouter();
  const cam = useMapCamera();
  const mapRef = useRef<HTMLDivElement>(null);
  const d = DESTS[dest];
  const m = routeMeters(d.route);
  const min = walkMin(m);
  const [sx, sy] = d.route[0];
  const [ex, ey] = d.route[d.route.length - 1];
  const mid: Pt = [(sx + ex) / 2, (sy + ey) / 2];

  const select = (k: DestKey) => {
    cam.setCenter(null);
    router.replace(`/pracoviska?ciel=${k}`, { scroll: false });
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const locate = () => {
    cam.setLocating(true);
    toast(t("locate.searching"));
    log("action", "moja_poloha");
    setTimeout(() => {
      cam.setZoom(2.2);
      cam.setCenter(START);
      toast(t("locate.ok"));
    }, 700);
  };

  return (
    <main className="content">
      <HeaderBar
        left={<HBtn icon="search" label={t("a11y.search")} onClick={ui.search} track="pracoviska:hladat" />}
        title={t("places.title")}
        right={<HBtn icon="dots" label={t("a11y.more")} track="pracoviska:menu" onClick={() => ui.more([
          { icon: "nav", label: t("more.nav"), track: "pracoviska:menu_nav", onClick: () => ui.go(`/navigacia?ciel=${dest}`) },
          { icon: "ext", label: t("more.gmaps"), track: "pracoviska:menu_gmaps", onClick: () => window.open(MAPS, "_blank", "noopener") },
          { icon: "help", label: t("more.help"), track: "pracoviska:menu_help", onClick: () => ui.help("places") },
        ], "pracoviska")} />}
      />

      <div className="chips">
        <L className={`chip ${chip === "kliniky" ? "chip--on" : ""}`} href="/pracoviska" data-track="pracoviska:cip_kliniky">{t("places.clinics")}</L>
        <L className={`chip ${chip === "mimo" ? "chip--on" : ""}`} href="/pracoviska?typ=mimo" data-track="pracoviska:cip_mimo_skoly">{t("places.outside")}</L>
      </div>

      {chip === "kliniky" ? (
        <>
          <div className="map" aria-label={t("places.map")} ref={mapRef}>
            <CampusMap
              dest={dest}
              mode="preview"
              zoom={cam.zoom}
              center={cam.center ?? (cam.zoom > 1 ? mid : null)}
              bubble={t("nav.min", { n: min })}
              onPin={() => ui.go(`/navigacia?ciel=${dest}`)}
            >
              <span className="map__north">S</span>
              <div className="map__ctrl" style={{ top: 188 }}>
                <button type="button" aria-label={t("places.zoom_in")} data-track="pracoviska:zoom_plus" onClick={() => cam.setZoom((z) => Math.min(2.6, z + 0.4))}><Icon name="plus" size={18} /></button>
                <hr />
                <button type="button" aria-label={t("places.zoom_out")} data-track="pracoviska:zoom_minus" onClick={() => { cam.setZoom((z) => Math.max(1, z - 0.4)); cam.setCenter(null); }}><Icon name="minus" size={18} /></button>
              </div>
              <div className="map__ctrl" style={{ top: 278 }}>
                <button type="button" aria-label={t("places.locate")} data-track="pracoviska:moja_poloha" className={cam.locating ? "is-locating" : ""} onClick={locate}><Icon name="locate" size={18} /></button>
              </div>
              <div className="map__scale">50 m<i /></div>
            </CampusMap>
          </div>

          <div className="route">
            <Icon name="walk" size={18} />
            <div className="route__body">
              <p className="t-bm">{t(`practice.${dest}`)} · {t("pavilion", { n: d.pavilion })}</p>
              <p className="t-cap muted">{t("places.walk", { min, m })}</p>
            </div>
            <L className="pill pill--lime" href={`/navigacia?ciel=${dest}`} data-track={`pracoviska:navigovat_${dest}`} style={{ padding: "10px 16px" }}>
              <Icon name="nav" size={14} />{t("places.navigate")}
            </L>
          </div>

          <div className="rows">
            {(["male", "kone", "prezuvavce", "osipane"] as const).map((k) => {
              const p = PRACTICES[k];
              const r = DESTS[k].route;
              const sel = k === dest;
              return (
                <div key={k} className={`place ${k === "male" ? "place--mine" : ""} ${sel ? "place--sel" : ""}`}>
                  <button type="button" className="place__main" onClick={() => select(k)} aria-pressed={sel} data-track={`pracoviska:vybrat_${k}`}>
                    <span className="place__ico"><Icon name={p.icon} size={22} /></span>
                    <span className="place__body">
                      <span className="t-title">{t(`practice.${k}`)}</span>
                      <span className="t-cap">{t("pavilion", { n: p.pavilion })} · {k === "male" ? t("places.your", { date: f.date(term.start) }) : p.next ? t("places.from", { date: f.date(p.next) }) : `${p.done} / ${p.total} h`} · {t("nav.min", { n: walkMin(routeMeters(r)) })}</span>
                    </span>
                  </button>
                  <L className="icon-btn icon-btn--sm" href={k === "male" ? "/termin" : `/zaznamnik?prax=${k}`} aria-label={k === "male" ? t("detail.title") : t("places.logbook")} data-track={`pracoviska:detail_${k}`}>
                    <Icon name="arrowR" size={18} />
                  </L>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="info info--blue"><Icon name="info" size={18} /><p>{t("profile.ext_info")}</p></div>
          <div className="rows">
            {EXTERNAL.map((x) => (
              <div key={x.key} className="place place--mine">
                <span className="place__ico"><Icon name={x.key} size={20} /></span>
                <span className="place__body"><span className="t-bm">{t(`ext.${x.key}`)}</span><span className="t-cap muted">{t("ext.row", { y: x.year })}</span></span>
                <span className="t-bm">{x.hours} h</span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
