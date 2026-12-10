"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { TERMS, term as getTerm, type TermKey } from "@/lib/data";
import { fmt } from "@/lib/format";
import { getT, type Lang, type T } from "@/lib/i18n";
import {
  emptyState, loadLang, loadLog, loadState, newSession, nowMs, saveLang, saveLog, saveState, seed,
  withAppliedSwap, withResolvedSwap, withSentSwap, type Ev, type State,
} from "@/lib/state";

/** Po koľkých sekundách „spolužiak“ prijme odoslanú žiadosť o výmenu. */
const CLASSMATE_DELAY_MS = 8000;

type Ctx = {
  ready: boolean;
  state: State;
  lang: Lang;
  t: T;
  f: ReturnType<typeof fmt>;
  term: ReturnType<typeof getTerm>;
  log: (type: string, name: string, meta?: Record<string, unknown>) => void;
  toast: (msg: string) => void;
  a: {
    login: (meta: Record<string, unknown>) => void;
    logout: () => void;
    setLang: (l: Lang) => void;
    confirm: () => void;
    requestSwap: (key: TermKey) => number;
    cancelSwap: (id: number) => void;
    respondReceived: (id: number, accept: boolean) => void;
    publishOffer: () => void;
    reset: () => void;
    exportLog: () => Ev[];
    clearLog: () => void;
  };
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp mimo AppProvider");
  return c;
}

export function toast(msg: string) {
  window.dispatchEvent(new CustomEvent("zp-toast", { detail: msg }));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setStateRaw] = useState<State>(emptyState);
  const [lang, setLangState] = useState<Lang>("sk");
  const stateRef = useRef(state);

  // načítanie z localStorage až v prehliadači (statický export)
  useEffect(() => {
    const s = loadState();
    stateRef.current = s;
    setStateRaw(s);
    setLangState(loadLang() ?? (navigator.language?.toLowerCase().startsWith("en") ? "en" : "sk"));
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setState = useCallback((fn: (s: State) => State) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    saveState(next);
    setStateRaw(next);
  }, []);

  const log = useCallback((type: string, name: string, meta?: Record<string, unknown>) => {
    const s = stateRef.current;
    if (!s.loggedIn) return;
    const l = loadLog();
    l.push({
      session: s.session,
      tester: s.tester,
      ts: nowMs(),
      type,
      name: name.slice(0, 120),
      path: location.pathname.replace(process.env.NEXT_PUBLIC_BASE_PATH || "", "") + location.search,
      meta: meta && Object.keys(meta).length ? JSON.stringify(meta) : undefined,
    });
    saveLog(l);
  }, []);

  const t = useMemo(() => getT(lang), [lang]);
  const f = useMemo(() => fmt(lang), [lang]);

  // simulovaný spolužiak: odoslanú žiadosť po chvíli prijme
  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => {
      const s = stateRef.current;
      const p = s.swaps.find((x) => x.direction === "sent" && x.status === "pending");
      if (!s.loggedIn || !p) return;
      if (Date.now() - new Date(p.created_at).getTime() < CLASSMATE_DELAY_MS) return;
      setState((st) => withAppliedSwap(st, p.id, "spoluziak"));
      log("action", "spoluziak_prijal_vymenu", { termin: p.term_key });
      toast(getT(lang)("notif.swap_ok", { g: TERMS[p.term_key].group }));
    }, 1500);
    return () => clearInterval(timer);
  }, [ready, lang, log, setState]);

  const a: Ctx["a"] = useMemo(
    () => ({
      login: (meta) => {
        const s = newSession();
        stateRef.current = s;
        saveState(s);
        setStateRaw(s);
        log("auth", "login", { ...meta, ua: navigator.userAgent.slice(0, 160), jazyk: lang });
      },
      logout: () => {
        log("auth", "logout");
        setState(() => emptyState());
      },
      setLang: (l) => {
        log("action", "jazyk:" + l);
        saveLang(l);
        setLangState(l);
      },
      confirm: () => {
        if (stateRef.current.confirmed_at) return;
        setState((s) => ({ ...s, confirmed_at: nowMs().replace("T", " ").slice(0, 19) }));
        log("action", "zapis_potvrdeny", { termin: stateRef.current.term_key });
      },
      requestSwap: (key) => {
        let id = 0;
        setState((s) => {
          const [n, newId] = withSentSwap(s, key);
          id = newId;
          return n;
        });
        log("action", "ziadost_o_vymenu_odoslana", { termin: key, ziadost: id });
        return id;
      },
      cancelSwap: (id) => {
        setState((s) => withResolvedSwap(s, id, "cancelled", "tester"));
        log("action", "ziadost_zrusena", { ziadost: id });
        toast(getT(lang)("flash.cancelled"));
      },
      respondReceived: (id, accept) => {
        const sw = stateRef.current.swaps.find((x) => x.id === id);
        if (!sw) return;
        if (accept) {
          setState((s) => withAppliedSwap(s, id, "tester"));
          log("action", "prijata_vymena_prijata", { termin: sw.term_key });
          toast(getT(lang)("flash.swapped", { range: fmt(lang).range(TERMS[sw.term_key].start, TERMS[sw.term_key].end) }));
        } else {
          setState((s) => withResolvedSwap(s, id, "rejected", "tester"));
          log("action", "prijata_vymena_odmietnuta");
          toast(getT(lang)("flash.rejected"));
        }
      },
      publishOffer: () => {
        setState((s) => ({ ...s, offer_published_at: nowMs() }));
        log("action", "termin_ponuknuty_na_vymenu");
        toast(getT(lang)("flash.published"));
      },
      reset: () => {
        setState((s) => seed(s));
        log("action", "reset_dat");
        toast(getT(lang)("flash.reset"));
      },
      exportLog: () => loadLog(),
      clearLog: () => saveLog([]),
    }),
    [lang, log, setState],
  );

  const value: Ctx = { ready, state, lang, t, f, term: getTerm(state.term_key), log, toast, a };

  return (
    <AppCtx.Provider value={value}>
      <Suspense fallback={null}>
        <ViewLogger />
      </Suspense>
      {children}
    </AppCtx.Provider>
  );
}

/** Zaloguje zobrazenie každej obrazovky (zmena URL). */
function ViewLogger() {
  const { ready, state, log } = useApp();
  const path = usePathname();
  const q = useSearchParams().toString();
  useEffect(() => {
    if (ready && state.loggedIn) log("view", path === "/" ? "domov" : path.replace(/^\//, "").replace(/\/$/, ""), q ? { q } : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, state.loggedIn, path, q]);
  return null;
}
