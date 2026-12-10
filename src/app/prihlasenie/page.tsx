"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { useSheets } from "@/components/sheets";
import { asset } from "@/lib/asset";

/**
 * Prihlásenie podľa Figmy. V MVP nič neoveruje – oba spôsoby vytvoria nového
 * testovača (Tester 01, 02…) a pustia ho do appky.
 */
export default function LoginPage() {
  const { ready, state, lang, t, a } = useApp();
  const ui = useSheets();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (ready && state.loggedIn) router.replace("/");
  }, [ready, state.loggedIn, router]);

  const login = (method: "ais" | "email") => {
    const fd = new FormData(form.current!);
    a.login({ method, email_vyplneny: !!String(fd.get("email") || "").trim(), heslo_vyplnene: !!String(fd.get("password") || "") });
    router.replace("/");
  };

  return (
    <>
      <div className="app">
        <main className="content content--gap14">
          <div>
            <button className="lang-btn" type="button" aria-label={t("lang.switch")} onClick={() => a.setLang(lang === "sk" ? "en" : "sk")} data-track="login:jazyk">
              <Icon name="globe" size={16} />
              {lang.toUpperCase()}
            </button>
          </div>

          <div className="school-logo" aria-hidden="true">
            <span className="ring r1" />
            <span className="ring r2" />
            <span className="accent" />
            <span className="disc" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/img/logo-uvlf.png")} alt="" width={116} height={116} />
          </div>

          <h1 className="t-big" style={{ textAlign: "center" }}>{t("login.title")}</h1>

          <button className="btn btn--lime" type="button" onClick={() => login("ais")} data-track="login:ais">{t("login.ais")}</button>

          <div className="or">{t("login.or")}</div>

          <form ref={form} className="form-card" noValidate onSubmit={(e) => { e.preventDefault(); login("email"); }}>
            <label className="field">
              <Icon name="mail" size={20} />
              <span className="field__body">
                <span className="field__label">{t("login.email")}</span>
                <input name="email" type="email" placeholder="lucia.kovacova@student.sk" autoComplete="off" autoCapitalize="none" spellCheck={false} />
              </span>
            </label>
            <label className="field">
              <Icon name="lock" size={20} />
              <span className="field__body">
                <span className="field__label">{t("login.password")}</span>
                <input name="password" type="password" placeholder="••••••••••" autoComplete="off" id="login-pass" />
              </span>
              <button type="button" className="field__eye" aria-label={t("login.show_password")} data-toggle-pass="login-pass" data-track="login:oko">
                <Icon name="eye" size={20} />
              </button>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", paddingRight: 6 }}>
              <button type="button" className="t-label" data-track="login:zabudnute_heslo" onClick={ui.forgot}>{t("login.forgot")}</button>
            </div>
            <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
          </form>

          <button className="btn btn--ghost" type="button" onClick={() => login("email")} data-track="login:email">{t("login.email_btn")}</button>
        </main>
      </div>
      <p className="desk-note">{t("desk.note")}</p>
    </>
  );
}
