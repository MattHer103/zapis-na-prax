# Zápis na prax · UVLF – MVP na používateľské testovanie

Mobilná webová aplikácia podľa prototypu **„Prototyp – UVLF 2.0“** z Figmy (súbor *Zápis na prax*).
Next.js 16 + React 19 + TypeScript, **statický export na GitHub Pages**. Žiadny server ani databáza:
stav testera aj log testu sa ukladajú v prehliadači jeho telefónu (localStorage).

**Živá verzia:** `https://ujacan88.github.io/zapis-na-prax/`

## Obrazovky

| Obrazovka | URL | Správanie v MVP |
|---|---|---|
| Prihlásenie (AIS / e-mail + heslo) | `/prihlasenie/` | naoko: nič sa neoveruje, klik pustí ďalej a vytvorí nového testovača (Tester 01, 02…) |
| Domov | `/` | mení sa podľa krokov testera (potvrdené, výmena…) |
| Termíny, filter ročníka | `/terminy/` | ✔ |
| Kalendár | `/kalendar/` | ✔ prepínanie mesiacov |
| Detail termínu → Potvrdiť zápis | `/termin/` | ✔ |
| Zapísané + pridať do kalendára | `/zapisane/` | ✔ stiahne .ics |
| Výmena – ponuky | `/vymena/` | ✔ |
| Žiadosť o výmenu | `/vymena/ziadost/?id=` | ✔ **spolužiak ju po ~8 s sám prijme** |
| Moje žiadosti (prijať/odmietnuť 6D) | `/vymena/ziadosti/` | ✔ |
| Pracoviská – mapa, navigácia | `/pracoviska/` | ✔ zoom, Google Maps |
| Profil, odborná prax | `/profil/` | ✔ |
| Záznamník praxe | `/zaznamnik/` | ✔ prepínanie praxe a týždňov |
| Nastavenia | `/nastavenia/` | jazyk SK/EN, **export logu CSV**, reset, odhlásenie |

Tlačidlá, ktoré v MVP zámerne nič nerobia (hľadanie, notifikácie, PDF, „Moja poloha“…), ukážu
krátku správu a do logu sa zapíšu ako `dead_click`. Uvidíš tak, čo testovači očakávali.

Scenár je zafixovaný na „dnes“ = **9. 11. 2026** (ako v prototype). Mení sa v `src/lib/data.ts`.
Oneskorenie „spolužiaka“ je v `src/components/AppProvider.tsx` (`CLASSMATE_DELAY_MS`).

## Ako testovať

1. Testovačovi daj telefón s otvorenou appkou alebo mu pošli odkaz.
2. Prihlási sa kliknutím na „Prihlásiť sa cez AIS“ (vyplniť nemusí nič).
3. Po teste: **Profil → Nastavenia → Stiahnuť log testu (CSV)**. Stiahne sa log všetkých
   testovačov z toho zariadenia. Potom **Odhlásiť sa**, ďalší testovač začne ako nový.

Formát CSV: `tester;session;ts;delta_s;type;name;path;meta`
- `type`: `view` (obrazovka), `click`, `dead_click` (nefunkčný prvok), `action` (zmena dát), `auth`
- `delta_s`: sekundy od predchádzajúcej udalosti v tej istej relácii

## Vývoj (PhpStorm)

```bash
npm install
npm run dev        # http://localhost:3000
```

## Nasadenie

Každý `git push` do vetvy `main` spustí GitHub Actions (`.github/workflows/pages.yml`),
ktorý appku zostaví a nasadí na GitHub Pages. Raz treba v repozitári nastaviť
**Settings → Pages → Source: GitHub Actions**.

## Štruktúra

```
src/app/(app)/…            obrazovky po prihlásení
src/app/prihlasenie/       prihlasovacia obrazovka
src/components/AppProvider stav appky, akcie, log, simulovaný spolužiak
src/components/Behaviors   log klikov, toasty, potvrdzovacie okná
src/components/Icon        ikony z Figmy
src/lib/data.ts            dáta scenára (termíny, praxe, záznamník)
src/lib/state.ts           stav v localStorage, výmeny, export CSV
src/lib/i18n/              preklady SK a EN
src/app/globals.css        design systém „Mini“ z Figmy
public/img/                logo UVLF, ilustrácia psa, mapa areálu
```
