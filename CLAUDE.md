# @metadonors/consent - pacchetto

Banner del consenso ai cookie usato dai siti Metadonors al posto di Cookiebot: Consent Mode v2 di Google, pannello
delle preferenze e registro dei consensi. Non è un sito: è una libreria che i siti `metadonors/web_*` includono.

## Questo pacchetto

- File, senza build e senza dipendenze:
  - `consent.js`: tutto il banner in un file, una funzione autoeseguita. I siti Astro lo includono inline,
    gli altri con `<script src>` dopo aver definito `window.mtdConsentConfig`.
  - `Consent.astro`: componente che mette `consent.js` nel `<head>` con la configurazione del sito. Va prima
    dello snippet di GTM, così i tag partono già con il consenso negato.
  - `server.js` e `server.d.ts`: `createConsentHandler()` per l'endpoint `/api/consent` dei siti.
  - `README.md`: istruzioni d'uso e tabella delle opzioni, da tenere allineata al codice.
- `package.json`: `private: true`, non è su npm. `exports`: `.` e `./Consent.astro`, `./server`, `./consent.js`.
  Peer dependency `astro >= 5`. Ramo principale `main`.
- Non ci sono test né `package-lock.json`: le modifiche si provano in un sito vero (vedi sotto).

### Come si rilascia una versione

1. Branch e pull request verso `main`. Nella stessa PR si alza `version` in `package.json` e si aggiorna il
   `README.md` se cambiano opzioni o comportamento.
2. Numero: patch per una correzione, minor per opzioni o testi nuovi che non cambiano il comportamento dei siti,
   major per tutto ciò che rompe la compatibilità (elenco sotto).
3. Dopo il merge, tag sul commit di `main` con lo stesso numero di `package.json`, con la `v` davanti, poi push
   del tag: `git tag v0.3.0 && git push origin v0.3.0`. Finora: `v0.1.0`, `v0.2.0`, uno per commit di rilascio.
4. Un tag pubblicato non si sposta e non si cancella: i siti lo citano nel `package.json` e il loro
   `package-lock.json` ne fissa il commit. Per correggere si fa una versione nuova.

### Come si aggiorna nei siti

- Ogni sito lo installa da GitHub con il tag:
  `"@metadonors/consent": "git+https://github.com/metadonors/web_cookie-consent.git#v0.2.0"`.
- Per aggiornare: cambiare il tag nel `package.json` del sito, `npm install` (aggiorna il `package-lock.json`),
  `npm run build` e `npm run check`, controllo del banner sull'anteprima Vercel, una PR per sito. Un sito che
  resta indietro funziona con la sua versione.
- Rilevato il 15 dicembre 2026 sui repo `web_*`: v0.2.0 su alleluia, cantierefundraising, donationbox-it,
  donodoo-en-com, donodoo-it, fundraisingexperience, metaface-it-legacy, riccardofriede-it, riseact-org; v0.1.0
  su web_metadonors-it. donorwall.io usa ancora Cookiebot da GTM.
- L'opzione `version` del sito non è la versione del pacchetto: cambiarla nel sito ripropone il banner a tutti
  i visitatori, e si fa quando cambiano i servizi che usano cookie.

### Compatibilità da non rompere (se cambia, è una versione major)

- Nome e formato del cookie: default `mtd_consent` (i siti possono cambiarlo con `cookieName`, per esempio FX
  usa `mtd_consent_fx`), JSON con `id`, `v`, `t`, `p`, `a`, `m`. Cambiarlo fa sparire tutte le scelte salvate.
- Opzioni di configurazione e loro default: `site`, `version`, `cookieName`, `cookieDomain`, `expiryDays`,
  `endpoint`, `policyUrl`, `categories`, `floatingButton`, `lang`, `marketingVendors`, `colors`, `texts`.
- Eventi nel `dataLayer`: `mtd_consent_update` e `cookie_consent_update` (lo stesso nome di Cookiebot), con
  l'oggetto `mtd_consent`. I trigger dei container GTM dei siti dipendono da questi nomi.
- Consent Mode v2: default tutto negato tranne `functionality_storage` e `security_storage`,
  `wait_for_update: 500`, `ads_data_redaction`; analytics su `analytics_storage`, marketing sui tre `ad_*`.
- API nel browser e attributi nell'HTML dei siti: `window.mtdConsent` (`get`, `open`, `onChange`),
  `window.mtdConsentConfig`, `data-mtd-consent-open`, `href="#cookie-settings"`,
  `<template data-mtd-consent="...">` per i contenuti bloccati fino al consenso.
- Registro: corpo inviato a `/api/consent` (`id`, `v`, `p`, `a`, `m`, `action`, `url`, `site`), azioni
  `accept`, `reject`, `save`, `close`, firma di `createConsentHandler({ site, sinkUrl, sinkToken,
  allowedOrigins })` e campi del record mandato al webhook n8n del registro. Se cambia il record, va adeguato
  anche il registro.
- Regole del Garante (linee guida cookie del 10/6/2021): la X vale come rifiuto, "Rifiuta" e "Accetta" con lo
  stesso peso, nessuna casella preselezionata, scelta valida 6 mesi (`expiryDays: 180`).
- `consent.js` resta un file solo, senza dipendenze, in JavaScript compatibile con browser vecchi (`var`,
  niente moduli): finisce inline nel `<head>` di ogni pagina.

### Fatti da sapere

- Lingue del banner: italiano, inglese, francese, spagnolo (`I18N` in `consent.js`). La lingua viene da
  `lang` o dalle prime due lettere di `<html lang>`; una lingua che non c'è ricade sull'italiano. Il testo
  cita solo le categorie attive sul sito e i fornitori di `marketingVendors` (segnaposto `{vendors}`).
- Accessibilità già presente: banner `role="region"`, pannello `role="dialog"` con `aria-modal`, focus
  intrappolato nel pannello, chiusura con Esc e ritorno del focus, interruttori `role="switch"`, pulsanti alti
  almeno 44 px, X e pulsante fisso 44×44, focus visibile con il colore `accent`. Manca la regola
  `prefers-reduced-motion` per le transizioni degli interruttori.
- Colori di default dal brand Metadonors: primario blu `#293d52`, accento giallo `#F8C014` (solo per il
  focus). Font: Ubuntu, Aller, poi quelli di sistema.
- Il README indica per i siti non Astro (Circle, app) lo script `https://metadonors.it/consent.js`: il 15
  dicembre 2026 quell'indirizzo risponde 404, quindi quella strada oggi non è attiva.
- Senza `CONSENT_LOG_URL` il registro finisce solo nei log di Vercel, che non sono un archivio durevole. Il
  token `CONSENT_LOG_TOKEN` sta solo nelle variabili di Vercel dei siti, mai nel codice.

## Regole comuni dei siti Metadonors (le parti che valgono qui)

Il resto delle regole comuni (deploy Vercel, SEO, GEO, redirect, sitemap, form verso Workplace) riguarda le
pagine di un sito: questo repo non ha pagine né deploy, è una libreria che i siti includono.

### Lingue dei testi del banner
- Ogni modifica ai testi si fa **in tutte le lingue del banner (it, en, fr, es), nella stessa PR**, anche se la
  richiesta parla solo dell'italiano.
- La traduzione usa la terminologia già presente in quella lingua. Nomi di prodotto mai tradotti: Riseact,
  Donodoo, DonationBox, Metaface, Tap2Pay, Together.
- I testi del banner sono informativa sui cookie: si traducono ma si segnalano nella PR come "da rivedere".
  L'italiano fa fede.
- Testi in italiano: tono diretto e concreto, frasi brevi, niente anglicismi se c'è la parola italiana.

### Consenso
- Il banner si carica prima di GTM, Consent Mode v2 tutto negato finché la persona non sceglie, registro dei
  consensi su `/api/consent` (variabili `CONSENT_LOG_URL` e `CONSENT_LOG_TOKEN`). Contenuti di terzi che
  tracciano (YouTube, mappe, widget) solo dopo il consenso.

### Accessibilità del banner (WCAG 2.1 AA)
- Contrasto almeno 4.5:1 per il testo (3:1 per testo grande ed elementi grafici), focus sempre visibile.
- Icone e pulsanti senza testo con `aria-label`.
- Tutto usabile da tastiera, pannello compreso (apertura, chiusura con Esc, ritorno del focus). Bersagli di
  almeno 44×44 px su mobile.
- Testi nella lingua dell'`<html lang>` della pagina, animazioni ferme con `prefers-reduced-motion`.
- Prima della PR: axe-core (o Lighthouse) senza errori su una pagina con il banner e con il pannello aperto.

### Verifica prima della PR
- Banner e pannello controllati a **390 px** (mobile) e **1440 px** (desktop), in ogni lingua del banner:
  niente scorrimento orizzontale, testi leggibili, pulsanti usabili. Screenshot nella PR.
- Prova in almeno un sito che usa il pacchetto, sul suo deploy di anteprima: banner, scelta, riapertura dal
  link "Preferenze cookie", eventi nel `dataLayer`, controllo dal telefono.
- Nella PR: cosa cambia, versione, lingue toccate, verifiche fatte, siti da aggiornare.
