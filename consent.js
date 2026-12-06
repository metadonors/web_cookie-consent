/*!
 * Metadonors - banner del consenso ai cookie (sostituisce Cookiebot).
 * Un solo file, senza dipendenze: i siti Astro lo includono inline con <Consent />, gli altri
 * (Circle, app) lo caricano con <script src> dopo aver definito window.mtdConsentConfig.
 *
 * Fa tre cose:
 * 1. subito, prima di GTM: Consent Mode v2 di Google con tutto negato, poi le scelte salvate;
 * 2. al caricamento della pagina: banner se manca una scelta valida, pannello delle preferenze;
 * 3. a ogni scelta: cookie mtd_consent, aggiornamento di Consent Mode, evento dataLayer
 *    "mtd_consent_update", registro sul server (endpoint), pulizia dei cookie revocati.
 *
 * Regole del Garante (linee guida cookie 10/6/2021): la X chiude e vale come rifiuto,
 * "Rifiuta" e "Accetta" hanno lo stesso peso, nessuna casella preselezionata,
 * la scelta si ripropone solo dopo 6 mesi o se cambia l'elenco (version).
 */
(function () {
  'use strict';
  var w = window;
  var d = document;
  if (w.mtdConsent && w.mtdConsent._ready) return;

  var DEFAULTS = {
    site: location.hostname.replace(/^www\./, ''),
    // da cambiare quando cambiano i servizi: chi ha già scelto vede di nuovo il banner
    version: '1',
    cookieName: 'mtd_consent',
    // es. ".metadonors.it" per condividere la scelta con i sottodomini
    cookieDomain: '',
    expiryDays: 180,
    endpoint: '/api/consent',
    policyUrl: '/cookie-policy/',
    // categorie mostrate nel pannello, oltre ai necessari
    categories: ['analytics', 'marketing'],
    // pulsante fisso in basso a sinistra per riaprire le preferenze
    floatingButton: true,
    colors: { primary: '#293d52', onPrimary: '#ffffff', accent: '#F8C014' },
    // lingua dei testi (it, en, fr, es); vuota = <html lang>
    lang: '',
    // chi c'è dietro la categoria marketing, citato nel banner e nel pannello
    marketingVendors: 'Meta',
    texts: {},
  };

  // testi per lingua: la lingua viene da config.lang o da <html lang>
  var I18N = {
    it: {
      title: 'Cookie e privacy',
      bodyBase: 'Usiamo cookie tecnici, necessari al funzionamento del sito.',
      bodyAnalytics: 'Con il tuo consenso usiamo anche cookie di statistica di terze parti (Google Analytics) per misurare le visite in forma aggregata.',
      bodyBoth: 'Con il tuo consenso usiamo anche cookie di statistica e di marketing di terze parti ({vendors}) per misurare le visite e le campagne.',
      bodyEnd: 'Chiudendo il banner con la X restano attivi solo i cookie tecnici. Puoi cambiare idea in ogni momento.',
      policy: 'Cookie policy',
      accept: 'Accetta tutti',
      reject: 'Rifiuta',
      customize: 'Personalizza',
      save: 'Salva le scelte',
      close: 'Chiudi: accetto solo i cookie tecnici',
      prefsTitle: 'Preferenze cookie',
      floating: 'Preferenze cookie',
      necessary: 'Necessari',
      necessaryDesc: 'Servono al funzionamento del sito e a ricordare le tue scelte.',
      analytics: 'Statistica',
      analyticsDesc: 'Google Analytics: misura in forma aggregata come viene usato il sito.',
      marketing: 'Marketing',
      marketingDesc: '{vendors}: misurano le campagne e mostrano annunci pertinenti.',
      preferences: 'Preferenze',
      preferencesDesc: 'Ricordano impostazioni come la lingua o il tema.',
      always: 'Sempre attivi',
    },
    en: {
      title: 'Cookies and privacy',
      bodyBase: 'We use technical cookies that the website needs to work.',
      bodyAnalytics: 'With your consent we also use third-party statistics cookies (Google Analytics) to measure visits in aggregate form.',
      bodyBoth: 'With your consent we also use third-party statistics and marketing cookies ({vendors}) to measure visits and campaigns.',
      bodyEnd: 'If you close the banner with the X, only technical cookies stay active. You can change your mind at any time.',
      policy: 'Cookie policy',
      accept: 'Accept all',
      reject: 'Reject',
      customize: 'Customise',
      save: 'Save choices',
      close: 'Close: technical cookies only',
      prefsTitle: 'Cookie preferences',
      floating: 'Cookie preferences',
      necessary: 'Necessary',
      necessaryDesc: 'Needed for the website to work and to remember your choices.',
      analytics: 'Statistics',
      analyticsDesc: 'Google Analytics: measures in aggregate form how the website is used.',
      marketing: 'Marketing',
      marketingDesc: '{vendors}: measure campaigns and show relevant ads.',
      preferences: 'Preferences',
      preferencesDesc: 'Remember settings such as language or theme.',
      always: 'Always active',
    },
    fr: {
      title: 'Cookies et confidentialité',
      bodyBase: 'Nous utilisons des cookies techniques, nécessaires au fonctionnement du site.',
      bodyAnalytics: 'Avec votre consentement, nous utilisons aussi des cookies de statistiques de tiers (Google Analytics) pour mesurer les visites de façon agrégée.',
      bodyBoth: 'Avec votre consentement, nous utilisons aussi des cookies de statistiques et de marketing de tiers ({vendors}) pour mesurer les visites et les campagnes.',
      bodyEnd: 'Si vous fermez le bandeau avec le X, seuls les cookies techniques restent actifs. Vous pouvez changer d’avis à tout moment.',
      policy: 'Politique de cookies',
      accept: 'Tout accepter',
      reject: 'Refuser',
      customize: 'Personnaliser',
      save: 'Enregistrer mes choix',
      close: 'Fermer : cookies techniques uniquement',
      prefsTitle: 'Préférences cookies',
      floating: 'Préférences cookies',
      necessary: 'Nécessaires',
      necessaryDesc: 'Indispensables au fonctionnement du site et pour mémoriser vos choix.',
      analytics: 'Statistiques',
      analyticsDesc: 'Google Analytics : mesure de façon agrégée l’utilisation du site.',
      marketing: 'Marketing',
      marketingDesc: '{vendors} : mesurent les campagnes et affichent des annonces pertinentes.',
      preferences: 'Préférences',
      preferencesDesc: 'Mémorisent des réglages comme la langue ou le thème.',
      always: 'Toujours actifs',
    },
    es: {
      title: 'Cookies y privacidad',
      bodyBase: 'Usamos cookies técnicas, necesarias para el funcionamiento del sitio.',
      bodyAnalytics: 'Con tu consentimiento usamos también cookies de estadística de terceros (Google Analytics) para medir las visitas de forma agregada.',
      bodyBoth: 'Con tu consentimiento usamos también cookies de estadística y de marketing de terceros ({vendors}) para medir las visitas y las campañas.',
      bodyEnd: 'Si cierras el banner con la X, solo quedan activas las cookies técnicas. Puedes cambiar de opinión en cualquier momento.',
      policy: 'Política de cookies',
      accept: 'Aceptar todo',
      reject: 'Rechazar',
      customize: 'Personalizar',
      save: 'Guardar mis opciones',
      close: 'Cerrar: solo cookies técnicas',
      prefsTitle: 'Preferencias de cookies',
      floating: 'Preferencias de cookies',
      necessary: 'Necesarias',
      necessaryDesc: 'Necesarias para el funcionamiento del sitio y para recordar tus opciones.',
      analytics: 'Estadística',
      analyticsDesc: 'Google Analytics: mide de forma agregada cómo se usa el sitio.',
      marketing: 'Marketing',
      marketingDesc: '{vendors}: miden las campañas y muestran anuncios relevantes.',
      preferences: 'Preferencias',
      preferencesDesc: 'Recuerdan ajustes como el idioma o el tema.',
      always: 'Siempre activas',
    },
  };

  var user = w.mtdConsentConfig || {};
  var cfg = {};
  for (var k in DEFAULTS) cfg[k] = user[k] !== undefined ? user[k] : DEFAULTS[k];
  var lang = String(cfg.lang || d.documentElement.lang || 'it').slice(0, 2).toLowerCase();
  var base = I18N[lang] || I18N.it;
  var vendors = cfg.marketingVendors || 'Meta';
  var t = {};
  for (var k2 in base) t[k2] = base[k2].replace('{vendors}', k2 === 'bodyBoth' ? 'Google, ' + vendors : vendors);
  // testo del banner: cita solo le categorie attive sul sito
  var hasMkt = cfg.categories.indexOf('marketing') >= 0;
  var hasAn = cfg.categories.indexOf('analytics') >= 0;
  t.body = [t.bodyBase, hasMkt ? t.bodyBoth : hasAn ? t.bodyAnalytics : '', t.bodyEnd].filter(Boolean).join(' ');
  for (var k4 in user.texts || {}) t[k4] = user.texts[k4];
  var colors = {};
  for (var k3 in DEFAULTS.colors) colors[k3] = (user.colors && user.colors[k3]) || DEFAULTS.colors[k3];

  var ALL = ['preferences', 'analytics', 'marketing'];
  var listeners = [];

  // ---------- 1. Consent Mode v2: subito, prima che GTM carichi i tag ----------
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag !== 'function') {
    w.gtag = function () {
      w.dataLayer.push(arguments);
    };
  }
  w.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    personalization_storage: 'denied',
    security_storage: 'granted',
    wait_for_update: 500,
  });
  w.gtag('set', 'ads_data_redaction', true);

  function googleState(c) {
    var a = c.analytics ? 'granted' : 'denied';
    var m = c.marketing ? 'granted' : 'denied';
    return {
      analytics_storage: a,
      ad_storage: m,
      ad_user_data: m,
      ad_personalization: m,
      personalization_storage: c.preferences ? 'granted' : 'denied',
    };
  }

  function readCookie() {
    var m = d.cookie.match(new RegExp('(?:^|;\\s*)' + cfg.cookieName + '=([^;]+)'));
    if (!m) return null;
    try {
      var v = JSON.parse(decodeURIComponent(m[1]));
      if (!v || v.v !== String(cfg.version) || !v.id || !v.t) return null;
      if (Date.now() - v.t > cfg.expiryDays * 864e5) return null;
      return v;
    } catch (e) {
      return null;
    }
  }

  function choicesOf(v) {
    return { necessary: true, preferences: !!v.p, analytics: !!v.a, marketing: !!v.m };
  }

  var saved = readCookie();
  var current = saved ? choicesOf(saved) : null;
  // eventi per i trigger di GTM: mtd_consent_update e, per i container nati con Cookiebot,
  // cookie_consent_update (stesso nome dell'evento di Cookiebot, i trigger esistenti restano validi)
  function pushEvents() {
    w.dataLayer.push({ event: 'mtd_consent_update', mtd_consent: current });
    w.dataLayer.push({ event: 'cookie_consent_update', mtd_consent: current });
  }

  if (current) {
    w.gtag('consent', 'update', googleState(current));
    pushEvents();
  }

  // ---------- 2. salvataggio della scelta ----------
  function uuid() {
    if (w.crypto && w.crypto.randomUUID) return w.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    });
  }

  function writeCookie(v) {
    var s =
      cfg.cookieName + '=' + encodeURIComponent(JSON.stringify(v)) +
      '; Max-Age=' + Math.round(cfg.expiryDays * 86400) + '; Path=/; SameSite=Lax';
    // il dominio padre vale solo se il sito ci sta dentro (non su anteprime *.vercel.app o localhost)
    var dom = String(cfg.cookieDomain || '').replace(/^\./, '');
    var h = location.hostname;
    if (dom && (h === dom || h.slice(-dom.length - 1) === '.' + dom)) s += '; Domain=.' + dom;
    if (location.protocol === 'https:') s += '; Secure';
    d.cookie = s;
  }

  // cookie lasciati dai servizi revocati: si cancellano su host e dominio padre
  var DROP = {
    analytics: [/^_ga($|_)/, /^_gid$/, /^_gat/],
    marketing: [/^_fbp$/, /^_fbc$/, /^_gcl_/, /^_uet/, /^li_/, /^_hj/],
  };
  function dropCookies(cat) {
    var names = d.cookie.split(';').map(function (c) {
      return c.split('=')[0].trim();
    });
    var host = location.hostname;
    var parts = host.split('.');
    var domains = ['', host];
    for (var i = 1; i < parts.length - 1; i++) domains.push('.' + parts.slice(i).join('.'));
    names.forEach(function (n) {
      if (!DROP[cat].some(function (re) { return re.test(n); })) return;
      domains.forEach(function (dom) {
        d.cookie = n + '=; Max-Age=0; Path=/' + (dom ? '; Domain=' + dom : '');
      });
    });
  }

  function log(v, action) {
    if (!cfg.endpoint) return;
    var body = JSON.stringify({
      id: v.id, v: v.v, p: v.p, a: v.a, m: v.m, action: action,
      url: location.origin + location.pathname, site: cfg.site,
    });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(cfg.endpoint, new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) { /* si prova con fetch */ }
    try {
      fetch(cfg.endpoint, { method: 'POST', body: body, keepalive: true, headers: { 'content-type': 'text/plain' } });
    } catch (e) { /* il registro non deve mai bloccare il sito */ }
  }

  function save(choices, action) {
    var before = current;
    var v = {
      id: (saved && saved.id) || uuid(),
      v: String(cfg.version),
      t: Date.now(),
      p: choices.preferences ? 1 : 0,
      a: choices.analytics ? 1 : 0,
      m: choices.marketing ? 1 : 0,
    };
    writeCookie(v);
    saved = v;
    current = choicesOf(v);
    w.gtag('consent', 'update', googleState(current));
    pushEvents();
    log(v, action);
    activateTemplates();
    listeners.forEach(function (fn) {
      try { fn(current); } catch (e) { /* listener del sito */ }
    });
    // revoca di qualcosa già concesso: i tag sono già caricati, si puliscono i cookie e si ricarica
    var revoked = before && ALL.some(function (c) { return before[c] && !current[c]; });
    if (revoked) {
      if (before.analytics && !current.analytics) dropCookies('analytics');
      if (before.marketing && !current.marketing) dropCookies('marketing');
      location.reload();
    }
  }

  // contenuti bloccati fino al consenso: <template data-mtd-consent="marketing">...</template>
  function activateTemplates() {
    if (!current) return;
    var list = d.querySelectorAll('template[data-mtd-consent]');
    for (var i = 0; i < list.length; i++) {
      var tpl = list[i];
      if (!current[tpl.getAttribute('data-mtd-consent')]) continue;
      var frag = tpl.content.cloneNode(true);
      // gli <script> clonati non partono: si ricreano
      var scripts = frag.querySelectorAll('script');
      for (var j = 0; j < scripts.length; j++) {
        var old = scripts[j];
        var s = d.createElement('script');
        for (var a = 0; a < old.attributes.length; a++) s.setAttribute(old.attributes[a].name, old.attributes[a].value);
        s.text = old.text;
        old.parentNode.replaceChild(s, old);
      }
      tpl.parentNode.replaceChild(frag, tpl);
    }
  }

  // ---------- 3. interfaccia ----------
  var root, banner, prefs, floating, lastFocus;

  function css() {
    var p = colors.primary, op = colors.onPrimary, ac = colors.accent;
    return (
      '.mtdc{position:fixed;z-index:2147483000;font:15px/1.5 Ubuntu,Aller,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#1d2733;box-sizing:border-box}' +
      '.mtdc *{box-sizing:border-box}' +
      '.mtdc[hidden]{display:none!important}' +
      '.mtdc-banner{left:16px;right:16px;bottom:16px;max-width:760px;margin:0 auto;background:#fff;border-radius:6px;box-shadow:0 8px 32px rgba(20,30,45,.28);padding:20px 20px 16px}' +
      '.mtdc h2{margin:0 40px 6px 0;font-size:17px;line-height:1.3;color:' + p + ';font-weight:700}' +
      '.mtdc p{margin:0 0 14px}' +
      '.mtdc a{color:' + p + ';text-decoration:underline;text-underline-offset:.15em}' +
      '.mtdc-actions{display:flex;flex-wrap:wrap;gap:8px}' +
      '.mtdc-btn{flex:1 1 150px;min-height:44px;padding:10px 16px;border-radius:4px;border:2px solid ' + p + ';background:' + p + ';color:' + op + ';font:inherit;font-weight:600;cursor:pointer}' +
      '.mtdc-btn:hover{filter:brightness(1.15)}' +
      '.mtdc-btn--ghost{background:#fff;color:' + p + '}' +
      '.mtdc-btn--ghost:hover{background:#eef1f4;filter:none}' +
      '.mtdc :focus-visible{outline:3px solid ' + ac + ';outline-offset:2px}' +
      '.mtdc-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:transparent;color:' + p + ';font-size:26px;line-height:1;cursor:pointer;border-radius:4px}' +
      '.mtdc-x:hover{background:#eef1f4}' +
      '.mtdc-prefs{inset:0;display:flex;align-items:center;justify-content:center;background:rgba(20,30,45,.55);padding:16px}' +
      '.mtdc-panel{position:relative;background:#fff;border-radius:6px;max-width:560px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:22px 20px 18px;box-shadow:0 8px 32px rgba(20,30,45,.35)}' +
      '.mtdc-cat{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding:12px 0;border-top:1px solid #e3e7ec}' +
      '.mtdc-cat strong{display:block;color:' + p + '}' +
      '.mtdc-cat span{display:block;font-size:14px;color:#46525f}' +
      '.mtdc-cat em{font-style:normal;font-size:13px;font-weight:600;color:#46525f;white-space:nowrap;padding-top:2px}' +
      '.mtdc-sw{position:relative;flex:0 0 auto;width:48px;height:28px}' +
      '.mtdc-sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}' +
      '.mtdc-sw i{position:absolute;inset:0;border-radius:14px;background:#8a96a3;transition:background .15s;pointer-events:none}' +
      '.mtdc-sw i:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}' +
      '.mtdc-sw input:checked+i{background:' + p + '}' +
      '.mtdc-sw input:checked+i:after{transform:translateX(20px)}' +
      '.mtdc-sw input:focus-visible+i{outline:3px solid ' + ac + ';outline-offset:2px}' +
      '.mtdc-float{left:16px;bottom:16px;width:44px;height:44px;border-radius:50%;border:0;background:' + p + ';color:' + op + ';cursor:pointer;display:grid;place-items:center;box-shadow:0 2px 10px rgba(20,30,45,.3)}' +
      '.mtdc-float svg{width:24px;height:24px}' +
      '.mtdc-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
      '@media (max-width:480px){.mtdc-banner{left:8px;right:8px;bottom:8px;padding:18px 14px 14px}.mtdc-btn{flex-basis:100%}}' +
      '@media print{.mtdc{display:none!important}}'
    );
  }

  function el(tag, attrs, html) {
    var e = d.createElement(tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function ensureRoot() {
    if (root) return;
    root = el('div', { id: 'mtd-consent', 'data-nosnippet': '' });
    root.appendChild(el('style', {}, css()));
    d.body.appendChild(root);
  }

  function showBanner() {
    ensureRoot();
    if (banner) return;
    banner = el(
      'section',
      { class: 'mtdc mtdc-banner', role: 'region', 'aria-labelledby': 'mtdc-title' },
      '<button type="button" class="mtdc-x" data-act="close" aria-label="' + esc(t.close) + '" title="' + esc(t.close) + '">&times;</button>' +
        '<h2 id="mtdc-title">' + esc(t.title) + '</h2>' +
        '<p>' + esc(t.body) + ' <a href="' + esc(cfg.policyUrl) + '">' + esc(t.policy) + '</a></p>' +
        '<div class="mtdc-actions">' +
        '<button type="button" class="mtdc-btn mtdc-btn--ghost" data-act="customize">' + esc(t.customize) + '</button>' +
        '<button type="button" class="mtdc-btn" data-act="reject">' + esc(t.reject) + '</button>' +
        '<button type="button" class="mtdc-btn" data-act="accept">' + esc(t.accept) + '</button>' +
        '</div>'
    );
    banner.addEventListener('click', onAction);
    root.appendChild(banner);
    if (floating) floating.hidden = true;
  }

  function hideBanner() {
    if (banner) {
      banner.remove();
      banner = null;
    }
    if (floating) floating.hidden = false;
  }

  function catRow(cat) {
    var on = current ? current[cat] : false;
    return (
      '<div class="mtdc-cat"><label for="mtdc-' + cat + '"><strong>' + esc(t[cat]) + '</strong><span>' + esc(t[cat + 'Desc']) + '</span></label>' +
      '<span class="mtdc-sw"><input type="checkbox" role="switch" id="mtdc-' + cat + '" data-cat="' + cat + '"' + (on ? ' checked' : '') + '><i></i></span></div>'
    );
  }

  function openPrefs() {
    ensureRoot();
    closePrefs();
    lastFocus = d.activeElement;
    var rows = '<div class="mtdc-cat"><div><strong>' + esc(t.necessary) + '</strong><span>' + esc(t.necessaryDesc) + '</span></div><em>' + esc(t.always) + '</em></div>';
    cfg.categories.forEach(function (c) {
      if (ALL.indexOf(c) >= 0) rows += catRow(c);
    });
    prefs = el(
      'div',
      { class: 'mtdc mtdc-prefs' },
      '<div class="mtdc-panel" role="dialog" aria-modal="true" aria-labelledby="mtdc-ptitle">' +
        '<button type="button" class="mtdc-x" data-act="close-prefs" aria-label="' + esc(t.close) + '" title="' + esc(t.close) + '">&times;</button>' +
        '<h2 id="mtdc-ptitle">' + esc(t.prefsTitle) + '</h2>' +
        '<p><a href="' + esc(cfg.policyUrl) + '">' + esc(t.policy) + '</a></p>' +
        rows +
        '<div class="mtdc-actions" style="margin-top:12px">' +
        '<button type="button" class="mtdc-btn mtdc-btn--ghost" data-act="save">' + esc(t.save) + '</button>' +
        '<button type="button" class="mtdc-btn" data-act="reject">' + esc(t.reject) + '</button>' +
        '<button type="button" class="mtdc-btn" data-act="accept">' + esc(t.accept) + '</button>' +
        '</div></div>'
    );
    prefs.addEventListener('click', onAction);
    prefs.addEventListener('keydown', trapKeys);
    root.appendChild(prefs);
    var first = prefs.querySelector('input,button.mtdc-btn');
    if (first) first.focus();
  }

  function closePrefs() {
    if (!prefs) return;
    prefs.remove();
    prefs = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function trapKeys(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      dismiss();
      return;
    }
    if (e.key !== 'Tab') return;
    var f = prefs.querySelectorAll('button,input,a[href]');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function none() {
    return { preferences: false, analytics: false, marketing: false };
  }
  function all() {
    var c = none();
    cfg.categories.forEach(function (k) { c[k] = true; });
    return c;
  }

  // X o Esc: senza una scelta precedente vale come rifiuto, altrimenti chiude e basta
  function dismiss() {
    if (!current) save(none(), 'close');
    closePrefs();
    hideBanner();
  }

  function onAction(e) {
    var b = e.target.closest('[data-act]');
    if (!b) {
      if (e.target === prefs) dismiss();
      return;
    }
    var act = b.getAttribute('data-act');
    if (act === 'customize') return openPrefs();
    if (act === 'close' || act === 'close-prefs') return dismiss();
    if (act === 'accept') save(all(), 'accept');
    else if (act === 'reject') save(none(), 'reject');
    else if (act === 'save') {
      var c = none();
      var inputs = prefs.querySelectorAll('input[data-cat]');
      for (var i = 0; i < inputs.length; i++) c[inputs[i].getAttribute('data-cat')] = inputs[i].checked;
      save(c, 'save');
    }
    closePrefs();
    hideBanner();
  }

  function showFloating() {
    if (!cfg.floatingButton || floating) return;
    ensureRoot();
    floating = el(
      'button',
      { type: 'button', class: 'mtdc mtdc-float', 'aria-label': t.floating, title: t.floating },
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5zm-4.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm2 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6.5-1a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/></svg>'
    );
    floating.addEventListener('click', openPrefs);
    root.appendChild(floating);
  }

  function init() {
    // link "Preferenze cookie" nel footer o nella cookie policy
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-mtd-consent-open],a[href="#cookie-settings"]');
      if (!a) return;
      e.preventDefault();
      openPrefs();
    });
    activateTemplates();
    showFloating();
    if (!current) showBanner();
  }

  w.mtdConsent = {
    _ready: true,
    get: function () { return current; },
    open: openPrefs,
    onChange: function (fn) { listeners.push(fn); },
    config: cfg,
    texts: t,
  };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})();
