"use client";

import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { HBtn, HeaderBar, L } from "@/components/ui";
import { EXTERNAL, PRACTICES } from "@/lib/data";
import { asset } from "@/lib/asset";

const MAPS = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("UVLF, Komenského 73, Košice");

export default function Places() {
  const chip = useSearchParams().get("typ") === "mimo" ? "mimo" : "kliniky";
  const { t, f, term } = useApp();

  return (
    <main className="content">
      <HeaderBar left={<HBtn icon="search" label={t("a11y.search")} />} title={t("places.title")} right={<HBtn icon="dots" label={t("a11y.more")} />} />

      <div className="chips">
        <L className={`chip ${chip === "kliniky" ? "chip--on" : ""}`} href="/pracoviska" data-track="pracoviska:cip_kliniky">{t("places.clinics")}</L>
        <L className={`chip ${chip === "mimo" ? "chip--on" : ""}`} href="/pracoviska?typ=mimo" data-track="pracoviska:cip_mimo_skoly">{t("places.outside")}</L>
      </div>

      {chip === "kliniky" ? (
        <>
          <div className="map" aria-label={t("places.map")}>
            <div className="map__inner" id="map-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("/img/mapa.svg")} alt="" width={354} height={330} />
              <span className="map__lbl map__street" style={{ left: 250, top: 6 }}>Komenského</span>
              <span className="map__lbl map__lbl--main" style={{ left: 96, top: 108 }}>{t("practice.male")}</span>
              <span className="map__lbl" style={{ left: 262, top: 58 }}>{t("practice.kone")}</span>
              <span className="map__lbl" style={{ left: 230, top: 118 }}>{t("places.rectorate")}</span>
              <span className="map__lbl" style={{ left: 96, top: 186 }}>{t("practice.prezuvavce")}</span>
              <span className="map__lbl" style={{ left: 96, top: 244 }}>{t("practice.osipane")}</span>
              <span className="map__lbl" style={{ left: 230, top: 184 }}>{t("places.exotics")}</span>
              <span className="map__lbl" style={{ left: 300, top: 232 }}>{t("places.park")}</span>
              <span className="map__lbl map__p" style={{ left: 28, top: 80 }}>P</span>
              <span className="map__lbl" style={{ left: 4, top: 126 }}>{t("places.gate")}</span>
              <span className="map__me" aria-label={t("places.you")} />
              <L className="map__pin" href="/termin" aria-label={t("practice.male")} data-track="pracoviska:pin"><Icon name="pes" size={18} /></L>
              <span className="map__bubble"><Icon name="walk" size={14} />3 min</span>
            </div>
            <span className="map__north">S</span>
            <div className="map__ctrl" style={{ top: 188 }}>
              <button type="button" data-zoom="1" aria-label={t("places.zoom_in")} data-track="pracoviska:zoom_plus"><Icon name="plus" size={18} /></button>
              <hr />
              <button type="button" data-zoom="-1" aria-label={t("places.zoom_out")} data-track="pracoviska:zoom_minus"><Icon name="minus" size={18} /></button>
            </div>
            <div className="map__ctrl" style={{ top: 278 }}>
              <button type="button" aria-label={t("places.locate")} data-soon="pracoviska:moja_poloha"><Icon name="locate" size={18} /></button>
            </div>
            <div className="map__scale">50 m<i /></div>
          </div>

          <div className="route">
            <Icon name="walk" size={18} />
            <div className="route__body">
              <p className="t-bm">{t("practice.male")} · {t("pavilion", { n: 12 })}</p>
              <p className="t-cap muted">{t("places.route")}</p>
            </div>
            <a className="pill pill--lime" href={MAPS} target="_blank" rel="noopener noreferrer" data-track="pracoviska:navigovat" style={{ padding: "10px 16px" }}>
              <Icon name="nav" size={14} />{t("places.navigate")}
            </a>
          </div>

          <div className="rows">
            <L className="place place--mine" href="/termin" data-track="pracoviska:male">
              <span className="place__ico"><Icon name="pes" size={22} /></span>
              <span className="place__body"><span className="t-title">{t("practice.male")}</span><span className="t-cap">{t("pavilion", { n: 12 })} · {t("places.your", { date: f.date(term.start) })}</span></span>
              <Icon name="arrowR" size={22} />
            </L>
            {(["kone", "prezuvavce", "osipane"] as const).map((k) => {
              const p = PRACTICES[k];
              return (
                <L key={k} className="place" href={`/zaznamnik?prax=${k}`} data-track={`pracoviska:${k}`}>
                  <span className="place__ico"><Icon name={p.icon} size={22} /></span>
                  <span className="place__body"><span className="t-title">{t(`practice.${k}`)}</span><span className="t-cap">{t("pavilion", { n: p.pavilion })} · {p.next ? t("places.from", { date: f.date(p.next) }) : `${p.done} / ${p.total} h`}</span></span>
                  <Icon name="arrowR" size={22} />
                </L>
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
