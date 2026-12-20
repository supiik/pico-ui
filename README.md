# @supiik/pico-ui

Spoločné UI aquaria a admin aplikácií produktov (admin-template, orgasm-admin, sharpn-admin, …).
Balík je zdrojový (TypeScript a Vue SFC bez buildu) – skompiluje ho Vite aplikácie. Prihlásenie a oprávnenia sú v `@supiik/pico-security`.

| Import | Obsah |
|---|---|
| `@supiik/pico-ui/ui/<komponent>` | komponenty shadcn-vue (Reka UI): button, input, label, card, table, badge, alert, dialog, sheet (`title` = názov pre čítačku), select (rozbaľovací výber s `v-model` a `placeholder`), native-select, textarea, separator |
| `@supiik/pico-ui/AppShell.vue`, `SidebarNav.vue`, `nav` | rám aplikácie: ľavé menu (sekcie, ikony, používateľ, odhlásenie, jazyk, téma), na mobile vysúvacie menu, vždy viditeľná horná lišta (`heading`, slot `#header`), miesto pre oznámenia (`#notices`), pätička s názvom a verziou (`version`, `build`); režim podpory `support` (text) zafarbí pätičku a pridá tlačidlo Ukončiť (`@end-support`); `hideNav` (sústredenie), `languages: false` (bez prepínača jazyka), `pageScroll` (posúva sa celá stránka) |
| `@supiik/pico-ui/portalNav` | `portalSections()` – ľavé menu: v aquariu celé (Prehľad, CRM, Prevádzka, Administrácia z registra aplikácií; produkty nie), v admin aplikácii len „Späť do aquaria“, jej stránky a jej produkt |
| `@supiik/pico-ui/DataTable.vue` | tabuľka dát: stĺpce, sloty buniek, akcie, načítanie, prázdny stav, zebra, tlačidlo Obnoviť (`@refresh`), kopírovanie hodnoty vľavo v každej bunke (`copy: false` vypne, `copy: (row) => text` prispôsobí), klikateľný riadok (`row-href` na detail záznamu alebo `@row-click`; klávesnica, Ctrl+klik = nová karta), stránkovanie 10 / 50 / 100 (pamätá sa; `:paginate="false"` vypne) |
| `@supiik/pico-ui/FormDialog.vue` | dialóg s formulárom (Uložiť/Zrušiť, chyba, spinner) |
| `@supiik/pico-ui/CopyButton.vue` | tlačidlo na skopírovanie hodnoty do schránky vľavo od hodnoty (tabuľky, prehľady) |
| `@supiik/pico-ui/CopyPasteField.vue` | obal poľa formulára: Kopírovať vľavo, vstup v strede, Vložiť vpravo |
| `@supiik/pico-ui/clipboard` | pomocné funkcie schránky (`copyText`, `pasteText`, `copyableText`, `setFieldValue`) |
| `@supiik/pico-ui/confirm` + `ConfirmHost.vue` | `await confirm({ title })` namiesto `window.confirm`; závažné zásahy `await confirmTyped({ title, reason: { label, required } })` – potvrdenie napísaním „áno“/„yes“, vráti dôvod alebo null |
| `@supiik/pico-ui/Spinner.vue` | indikátor asynchrónnej operácie (povinný pri každom čakaní) |
| `@supiik/pico-ui/AppIcon.vue`, `icons`, `iconNames` | ikony aplikácií podľa názvu z registra |
| `@supiik/pico-ui/locale` | jazyk SK/EN: `locale`, `setLocale`, `createT({ sk, en })` (parametre `{x}`, tvary podľa `count`: `1|2–4|5+`), `formatDate`, `missingKeys` pre test |
| `@supiik/pico-ui/colorTheme` | svetlá / tmavá / podľa zariadenia (trieda `dark` na `<html>`, localStorage `theme`) |
| `@supiik/pico-ui/prefs` | `carryPrefs(url)` – odkaz do inej aplikácie nesie `?lang=&theme=`; cieľ ich prevezme pri načítaní |
| `@supiik/pico-ui/PrefsSwitch.vue` | prepínač jazyka a témy (v AppShell je v pätičke menu) |
| `@supiik/pico-ui/notices`, `NoticeBar.vue`, `NoticeBell.vue`, `MaintenanceScreen.vue` | oznámenia z aquaria (statický JSON `<VITE_NOTICES_URL>/operators.json` alebo `customers-<produkt>.json`): `useNotices({ url, file, product })`, pruh nad obsahom (slot `#notices` v AppShell), zvonček v hornej lište (`#header`), stránka údržby pre zákazníkov |
| `@supiik/pico-ui/LoginShell.vue`, `login` | spoločná prihlasovacia obrazovka: e-mail a heslo (tlačidlo oka na zobrazenie hesla podržaním, vyžaduje `@lucide/vue`), druhý faktor (TOTP), zabudnuté heslo; branding len konfiguráciou (`brand`: názov a logo produktu, voliteľne organizácia; logo len z tej istej stránky alebo https, `safeLogoUrl`); stav riadi `@supiik/pico-security` (`step`, `busy`, `error`), chyby zámerne neprezradia, či účet existuje |
| `@supiik/pico-ui/utils` | `cn()` |
| `@supiik/pico-ui/theme.css` | téma Tailwind 4 (farby, zaoblenie, písmo) |
| `@supiik/pico-ui/MockBar.vue` | **len lokálny vývoj** (`npm run dev:mock`): plávajúci prepínač ukážkového účtu (`roles`, `current`, `@select`); načítať len pri `VITE_MOCK` cez `defineAsyncComponent` |

## Použitie v aplikácii

```bash
npm i git+https://github.com/supiik/pico-ui.git#<commit>
npm i reka-ui @lucide/vue @vueuse/core class-variance-authority clsx tailwind-merge tw-animate-css
```

`src/global.css`:

```css
@import "tailwindcss";
@import "@supiik/pico-ui/theme.css";
@source "../node_modules/@supiik/pico-ui/src";
```

`vite.config.ts`: `optimizeDeps: { exclude: ['@supiik/pico-ui'] }`. Raz v `App.vue`: `<ConfirmHost />`.

## Zmeny

Zmena → test (`npm test`, `npm run typecheck`) → nová verzia v `package.json` → commit (s `dist/`) → v aplikáciách
`npm i git+https://github.com/supiik/pico-ui.git#<commit>`.
