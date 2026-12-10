"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useApp } from "@/components/AppProvider";
import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, state, t } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && !state.loggedIn) router.replace("/prihlasenie/");
  }, [ready, state.loggedIn, router]);

  if (!ready || !state.loggedIn) return <div className="app" />;

  return (
    <>
      <div className="app">
        <Suspense fallback={null}>{children}</Suspense>
        <TabBar labels={{ nav: t("tab.nav"), home: t("tab.home"), terms: t("tab.terms"), places: t("tab.places"), profile: t("tab.profile") }} />
      </div>
      <p className="desk-note">{t("desk.note")}</p>
    </>
  );
}
