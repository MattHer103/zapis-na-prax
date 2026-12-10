"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { download } from "@/lib/state";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

/** Odkaz bez prefetchu – každé zobrazenie obrazovky sa tak zaloguje len pri skutočnej návšteve. */
export function L(props: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props} />;
}

/** Kruhové tlačidlo v hlavičke. Bez href = funkcia mimo MVP (toast + log „mŕtvy klik“). */
export function HBtn({ icon, label, href, className = "", onClick, track }: { icon: string; label: string; href?: string; className?: string; onClick?: () => void; track?: string }) {
  if (!href) {
    return (
      <button type="button" className={`icon-btn ${className}`} aria-label={label} onClick={onClick} data-track={track || `hlavicka:${icon}`} {...(onClick ? {} : { "data-soon": `hlavicka:${icon}` })}>
        <Icon name={icon} size={20} />
      </button>
    );
  }
  return (
    <L className={`icon-btn ${className}`} href={href} aria-label={label} data-track={label}>
      <Icon name={icon} size={20} />
    </L>
  );
}

export function HeaderBar({ left, title, right }: { left: ReactNode; title: string; right: ReactNode }) {
  return (
    <header className="hdr">
      {left}
      <h1 className="hdr__title">{title}</h1>
      {right}
    </header>
  );
}

/** Kruhový progres (profil – kliniky). */
export function Ring({ pct }: { pct: number }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" aria-label={`${pct} %`}>
      <svg width="40" height="40" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r={r} fill="none" stroke="#dce1ec" strokeWidth="4" />
        <circle cx="20" cy="20" r={r} fill="none" stroke={pct >= 100 ? "#15235a" : "#ffd83d"} strokeWidth="4" strokeLinecap="round" strokeDasharray={c.toFixed(2)} strokeDashoffset={(c * (1 - pct / 100)).toFixed(2)} transform="rotate(-90 20 20)" />
      </svg>
      <span>{pct}</span>
    </div>
  );
}

/** Oblúkový „ryskový“ graf hodín (profil). */
export function Gauge({ done, total }: { done: number; total: number }) {
  const n = 46;
  const filled = Math.round((n * done) / total);
  const lines = Array.from({ length: n }, (_, i) => {
    const a = Math.PI - (Math.PI * i) / (n - 1);
    const on = i < filled;
    const r1 = 146, r0 = r1 - (on ? 26 : 18);
    return (
      <line key={i} style={{ animationDelay: `${120 + i * 14}ms` }} x1={(157 + r0 * Math.cos(a)).toFixed(1)} y1={(160 - r0 * Math.sin(a)).toFixed(1)} x2={(157 + r1 * Math.cos(a)).toFixed(1)} y2={(160 - r1 * Math.sin(a)).toFixed(1)} stroke={on ? "#15235a" : "rgba(21,35,90,.22)"} strokeWidth="3" strokeLinecap="round" />
    );
  });
  return (
    <svg width="314" height="170" viewBox="0 0 314 170" aria-hidden="true">
      {lines}
    </svg>
  );
}

/** Formulár s akciou v prehliadači; voliteľne s potvrdzovacím oknom (rieši Behaviors). */
export function ActionForm({
  run, children, confirm, className, style,
}: {
  run: () => void;
  children: ReactNode;
  confirm?: { title: string; text: string; ok: string };
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
      className={className}
      style={style}
      data-confirm={confirm?.text}
      data-confirm-title={confirm?.title}
      data-confirm-ok={confirm?.ok}
    >
      {children}
    </form>
  );
}

/** Stiahne prax do kalendára (.ics) – vytvorí sa priamo v prehliadači. */
export function IcsButton({ className, track }: { className: string; track: string }) {
  const { state, t, term, log } = useApp();
  const onClick = () => {
    log("action", "kalendar_ics_stiahnuty", { termin: term.key });
    const d = term.start.replaceAll("-", "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UVLF//Zapis na prax//SK", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:prax-${term.key}-${state.session}@zapis-na-prax`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Bratislava:${d}T073000`,
      `DTEND;TZID=Europe/Bratislava:${d}T140000`,
      "RRULE:FREQ=DAILY;COUNT=5",
      `SUMMARY:${t("ics.summary")}`,
      `LOCATION:${t("ics.location").replaceAll(",", "\\,")}`,
      `DESCRIPTION:${t("ics.description")}`,
      "END:VEVENT", "END:VCALENDAR", "",
    ].join("\r\n");
    download("prax-male-zvierata.ics", ics, "text/calendar;charset=utf-8");
  };
  return (
    <button type="button" className={className} onClick={onClick} data-track={track}>
      {t("done.add_cal")}
    </button>
  );
}
