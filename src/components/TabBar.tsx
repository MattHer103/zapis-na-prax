"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const HIDDEN = [/^\/termin$/, /^\/zapisane$/, /^\/vymena\/ziadost\//, /^\/navigacia/];

function activeTab(p: string) {
  if (p === "/" || p.startsWith("/upozornenia")) return "domov";
  if (/^\/(terminy|kalendar|vymena)/.test(p)) return "terminy";
  if (p.startsWith("/pracoviska")) return "pracoviska";
  return "profil";
}

export function TabBar({ labels }: { labels: { nav: string; home: string; terms: string; places: string; profile: string } }) {
  const p = usePathname().replace(/\/$/, "") || "/";
  if (HIDDEN.some((r) => r.test(p))) return null;
  const on = activeTab(p);
  const tabs = [
    ["domov", "/", "home", labels.home],
    ["terminy", "/terminy", "calendar", labels.terms],
    ["pracoviska", "/pracoviska", "map", labels.places],
    ["profil", "/profil", "user", labels.profile],
  ] as const;
  return (
    <div className="tabbar-wrap">
      <nav className="tabbar" aria-label={labels.nav}>
        <span className="tabbar__pill" aria-hidden="true" style={{ transform: `translateX(${tabs.findIndex(([k]) => k === on) * 73.33}px)` }} />
        {tabs.map(([k, href, icon, label]) => (
          <Link key={k} prefetch={false} href={href} className={on === k ? "on" : ""} aria-label={label} aria-current={on === k ? "page" : undefined} data-track={`tab:${k}`}>
            <Icon name={icon} size={22} />
          </Link>
        ))}
      </nav>
    </div>
  );
}
