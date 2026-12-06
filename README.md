# @metadonors/consent

Banner del consenso ai cookie per i siti Metadonors. Sostituisce Cookiebot.

- Consent Mode v2 di Google: tutto negato finché la persona non sceglie. GTM e GA4 lo leggono da soli.
- Banner conforme alle linee guida del Garante (10/6/2021): X = rifiuto, Rifiuta e Accetta con lo stesso peso, nessuna casella preselezionata, scelta valida 6 mesi.
- Pannello delle preferenze per categoria (preferenze, statistica, marketing), riapribile dal pulsante fisso o da un link `data-mtd-consent-open` / `href="#cookie-settings"`.
- Registro dei consensi su `/api/consent`, come prova del consenso.
- Contenuti bloccati fino al consenso: `<template data-mtd-consent="marketing">…</template>` (es. video YouTube, Buy Button Shopify).

## Sito Astro

```astro
---
import Consent from '@metadonors/consent';
---
<head>
  <Consent config={{ site: 'metadonors.it', version: '1', cookieDomain: '.metadonors.it' }} />
  <!-- poi lo snippet di GTM -->
</head>
```

`src/pages/api/consent.ts`:

```ts
import { createConsentHandler } from '@metadonors/consent/server';
import { CONSENT_LOG_URL, CONSENT_LOG_TOKEN } from 'astro:env/server';
export const prerender = false;
const handler = createConsentHandler({ site: 'metadonors.it', sinkUrl: CONSENT_LOG_URL, sinkToken: CONSENT_LOG_TOKEN });
export const POST = handler;
export const OPTIONS = handler;
```

In GTM: mettere in pausa o eliminare il tag Cookiebot. I tag non Google (es. Meta Pixel) devono avere in "Impostazioni consenso" il consenso aggiuntivo `ad_storage`. Eventi nel dataLayer a ogni caricamento con una scelta salvata e a ogni nuova scelta: `mtd_consent_update` e `cookie_consent_update` (lo stesso di Cookiebot, così i trigger dei container esistenti funzionano senza modifiche). Prima della scelta nessun evento: i tag legati a questi trigger non partono.

## Sito non Astro (Circle, app)

```html
<script>window.mtdConsentConfig = { site: 'community.cantierefundraising.it', endpoint: 'https://metadonors.it/api/consent' };</script>
<script src="https://metadonors.it/consent.js"></script>
```

Il sito che ospita l'endpoint deve elencare l'origine in `allowedOrigins`.

## Opzioni

| Chiave | Default | Note |
| --- | --- | --- |
| `site` | hostname | finisce nel registro |
| `version` | `'1'` | cambiarla quando cambiano i servizi: il banner si ripropone |
| `cookieDomain` | host | `.dominio.it` per condividere la scelta con i sottodomini |
| `expiryDays` | 180 | |
| `endpoint` | `/api/consent` | `false` per non registrare |
| `policyUrl` | `/cookie-policy/` | |
| `categories` | `['analytics','marketing']` | solo quelle usate dal sito: il testo del banner cambia di conseguenza |
| `floatingButton` | `true` | |
| `lang` | `<html lang>` | `it`, `en`, `fr`, `es` |
| `marketingVendors` | `'Meta'` | es. `'Meta, LinkedIn'`: compare nel banner e nel pannello |
| `colors` | blu `#293d52`, giallo `#F8C014` | |
| `texts` | per lingua | sovrascrive le singole stringhe |

API nel browser: `mtdConsent.get()`, `mtdConsent.open()`, `mtdConsent.onChange(fn)`.
