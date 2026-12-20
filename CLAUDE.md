# pico-ui – pokyny pre Claude

Zdrojový balík `@supiik/pico-ui`: spoločné UI aquaria, admin aplikácií a produktov. Popis exportov v README.md. Komentáre v kóde po anglicky (MGT-ADR-INT-015; starší kód so slovenskými komentármi sa prepisuje pri zmene).
- **Jazyky SK a EN:** žiadny text napevno – všetko cez `pt('kľúč')` z `messages.ts` (oba jazyky, test na rovnaké kľúče). Jazyk
  `locale.ts` (cookie `locale`), téma `colorTheme.ts` (localStorage `theme`, trieda `dark`); medzi aplikáciami sa prenášajú
  v odkazoch (`prefs.ts`, `?lang=&theme=`). Nové farby vždy pre `:root` aj `.dark` v `theme.css` (kontrast WCAG AA).
Bezpečnosť (logika prihlásenia, tokeny, oprávnenia, kontrakt) je v samostatnom balíku `@supiik/pico-security` – sem nepatrí.
Sem patrí len **vzhľad** prihlásenia (`LoginShell.vue`, `login.ts`: kroky, chyby na zobrazenie, kontrola loga), ktorý riadi pico-security.

- **Git commity po anglicky** (conventional commits). **Kľúče a heslá nikdy do gitu.**
- **UI:** komponenty shadcn-vue (register new-york-v4, Reka UI) v `src/ui/` s relatívnymi importmi; vlastné úpravy označ komentárom
  („úprava oproti registru“). Vyššie komponenty v `src/components/` (AppShell, SidebarNav, DataTable, FormDialog, CopyButton, CopyPasteField, ConfirmHost, Spinner, AppIcon).
  Všetky tabuľky majú zebru (`ui/table/Table.vue`), tabuľky s dátami zo servera tlačidlo Obnoviť (`DataTable @refresh`) a riadok so záznamom, ktorý má detail, je klikateľný (`row-href` / `@row-click`); každé čakanie spinner, potvrdenie cez `confirm()` (nie `window.confirm`).
  **UI štandard kopírovania (`DEV-ADR-INT-007`):** v `DataTable` a prehľadoch je vľavo od hodnoty `CopyButton` (`copy: (row) => text` pri formátovaných/zložených stĺpcoch, `copy: false` pri stavoch); v editačných dialógoch (`FormDialog`) sú textové/číselné polia obalené v `CopyPasteField` (Kopírovať vľavo, Vložiť vpravo).
- Ikony aplikácií: názov v `iconNames.ts` (bez Vue – používa ho aj syntéza CDK), komponent v `icons.ts`.
- Prístupnosť: ovládanie klávesnicou, viditeľné zameranie, texty pre čítačku, veľkosti v `rem`.
- Balík je zdrojový (Vite ho skompiluje), okrem `dist/iconNames.js` pre Node (syntéza CDK nespúšťa TypeScript z `node_modules`);
  vytvára ho `npm run build` (aj `npm test`), commituj ho s `src/`. Súbor so stavom (napr. `confirm.ts`) nikdy nedávaj do `dist/` –
  vznikli by dve inštancie.
- Verzie: zmena → `version` v package.json → commit → aplikácie si zmenia commit v závislosti `git+https://github.com/supiik/pico-ui.git#<commit>`.
- Pred commitom `npm test` a `npm run typecheck`.
