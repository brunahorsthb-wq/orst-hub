/*!
 * ORST Telemetria v1
 * Coleta ANÔNIMA de uso para o painel "Usabilidade" do ORST Hub.
 *
 * - Não usa o login nem o Firebase do aplicativo: envia direto para a coleção
 *   `telemetria` do projeto orst-hub pela API REST do Firestore.
 * - Não coleta nome, e-mail, uid, conteúdo digitado nem URLs com dados pessoais.
 *   O "usuário" é um identificador aleatório guardado no navegador (aparelho).
 * - Nunca lança erro nem bloqueia o aplicativo: qualquer falha é ignorada.
 *
 * Uso em um app (veja TELEMETRIA.md):
 *   <script>window.ORST_TELEMETRIA = { app: 'meuapp', base: '%BASE_URL%', rotas: {...} }</script>
 *   <script src="/orst-telemetria.js" defer></script>
 *   ...e, quando quiser registrar uma funcionalidade: window.orstTelemetria.evento('Nome da funcionalidade')
 */
(function (w, d) {
  if (w.orstTelemetria) return;

  var CFG = {
    projeto: 'orst-hub',
    chave: 'AIzaSyDckc-dqMWclEyy5VD1e9atvA1Q-kHPaqk',
    colecao: 'telemetria',
    versao: 1,
    sessaoMin: 30,      // nova sessão (= novo acesso) após 30 min sem atividade
    tickSeg: 15,        // granularidade do tempo de uso
    inativoSeg: 60,     // sem interação por 60s não conta como tempo de uso
    flushSeg: 300,      // envia o tempo acumulado a cada 5 min de uso
    dedupeMs: 10000     // ignora a mesma funcionalidade repetida em 10s
  };
  var URL = 'https://firestore.googleapis.com/v1/projects/' + CFG.projeto +
    '/databases/(default)/documents/' + CFG.colecao + '?key=' + CFG.chave;

  var app = null, rotas = null, base = '', rotaAnt = null, ultF = {}, acumulado = 0, ultInteracao = Date.now(), timer = null;

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function rid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).slice(0, 24); }
  function hoje() { var t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 10); }
  function desligado() { var hn = w.location.hostname || ''; return ls('orst_t_off') === '1' || hn === 'localhost' || hn.indexOf('--teste') >= 0; }
  function vid() { var v = ls('orst_t_vid'); if (!v) { v = rid(); ls('orst_t_vid', v); } return v; }
  function plat() { return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop'; }
  function pwa() { try { return w.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }

  // Sessão por aplicativo. Retorna {id, nova}.
  function sessao(a, tocar) {
    var k = 'orst_t_s_' + a, s = null, now = Date.now();
    try { s = JSON.parse(ls(k) || 'null'); } catch (e) {}
    var nova = !s || now - s.t > CFG.sessaoMin * 60000;
    if (nova) s = { id: rid(), t: now };
    else if (tocar !== false) s.t = now;
    ls(k, JSON.stringify(s));
    return { id: s.id, nova: nova };
  }

  function enviar(a, ev, extra, keep) {
    if (!a || desligado()) return;
    extra = extra || {};
    var f = {
      app: { stringValue: a }, ev: { stringValue: ev }, vid: { stringValue: vid() },
      sid: { stringValue: sessao(a).id }, dia: { stringValue: hoje() },
      ts: { timestampValue: new Date().toISOString() }, v: { integerValue: String(CFG.versao) },
      plat: { stringValue: plat() }, pwa: { booleanValue: pwa() }
    };
    if (extra.f) f.f = { stringValue: String(extra.f).slice(0, 60) };
    if (extra.seg != null) f.seg = { integerValue: String(Math.max(0, Math.min(43200, Math.round(extra.seg)))) };
    try {
      fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: f }),
        keepalive: !!keep, mode: 'cors', credentials: 'omit' }).catch(function () {});
    } catch (e) {}
  }

  // Abertura (novo acesso) e retorno (voltou em outro dia)
  function abrir(a) {
    var s = sessao(a);
    if (!s.nova) return;
    var k = 'orst_t_ult_' + a, ult = ls(k), h = hoje();
    enviar(a, 'abertura');
    if (ult && ult < h) enviar(a, 'retorno');
    ls(k, h);
  }

  // Tempo de uso: conta apenas com a página visível e com interação recente
  function tick() {
    if (!app || d.visibilityState !== 'visible') return;
    if (Date.now() - ultInteracao > CFG.inativoSeg * 1000) return;
    acumulado += CFG.tickSeg;
    sessao(app);
    if (acumulado >= CFG.flushSeg) flush(false);
  }
  function flush(keep) {
    if (app && acumulado >= 5) enviar(app, 'tempo', { seg: acumulado }, keep);
    acumulado = 0;
  }
  function interagiu() { ultInteracao = Date.now(); }

  // Rotas de SPA → funcionalidades e login
  // caminho sem o prefixo do site (ex.: /cafe/app/clima → /app/clima quando o app roda em /cafe/)
  function caminho() {
    var p = location.pathname;
    if (base && p.toLowerCase().indexOf(base) === 0) p = p.slice(base.length - 1);
    return (p.replace(/\/+$/, '') || '/').toLowerCase();
  }
  function casa(p, prefixo) { prefixo = prefixo.toLowerCase(); return p === prefixo || p.indexOf(prefixo === '/' ? '/' : prefixo + '/') === 0; }
  function funcDaRota(p) {
    if (!rotas || !rotas.mapa) return null;
    var lista = rotas.mapa.slice().sort(function (x, y) { return y[0].length - x[0].length; });
    for (var i = 0; i < lista.length; i++) if (casa(p, lista[i][0])) return lista[i][1];
    return null; // rotas não mapeadas não são registradas (evita dados pessoais em URLs)
  }
  function ehLogin(p) { return !!(rotas && rotas.login && rotas.login.some(function (x) { return casa(p, x); })); }
  function ehArea(p) { return !!(rotas && rotas.area && rotas.area.some(function (x) { return casa(p, x); })); }
  function mudouRota() {
    var p = caminho();
    if (p === rotaAnt) return;
    if (rotaAnt && ehLogin(rotaAnt) && !ehLogin(p) && ehArea(p)) api.login();
    rotaAnt = p;
    var f = funcDaRota(p);
    if (f) api.evento(f);
  }
  function observarRotas() {
    ['pushState', 'replaceState'].forEach(function (m) {
      var orig = history[m];
      if (typeof orig !== 'function') return;
      history[m] = function () { var r = orig.apply(this, arguments); setTimeout(mudouRota, 0); return r; };
    });
    w.addEventListener('popstate', mudouRota);
    mudouRota();
  }

  var api = {
    versao: CFG.versao,
    /** Define/troca o aplicativo atual (ex.: Hub → Finanças na mesma página). */
    app: function (id) {
      if (!id || id === app) return;
      flush(false);
      app = id;
      abrir(app);
    },
    /** Registra o uso de uma funcionalidade do aplicativo atual. */
    evento: function (nome, appId) {
      var a = appId || app;
      if (!a || !nome) return;
      sessao(a);
      var k = a + '|' + nome, now = Date.now();
      if (ultF[k] && now - ultF[k] < CFG.dedupeMs) return;
      ultF[k] = now;
      enviar(a, 'funcionalidade', { f: nome });
    },
    /** Registra um login bem-sucedido (sem dados da conta). */
    login: function (appId) { enviar(appId || app, 'login'); },
    /** Hub: registra o clique em um card de aplicativo. */
    abrirApp: function (destino) { enviar('hub', 'abrir_app', { f: destino }); },
    /** Liga/desliga a coleta neste aparelho. */
    desligar: function (sim) { ls('orst_t_off', sim ? '1' : '0'); },
    desligado: desligado
  };
  w.orstTelemetria = api;

  try {
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { w.addEventListener(e, interagiu, { passive: true, capture: true }); });
    d.addEventListener('visibilitychange', function () {
      if (d.visibilityState === 'hidden') flush(true);
      else { interagiu(); if (app) abrir(app); }
    });
    w.addEventListener('pagehide', function () { flush(true); });
    timer = setInterval(tick, CFG.tickSeg * 1000);

    var conf = w.ORST_TELEMETRIA || {};
    var cs = d.currentScript;
    var id = conf.app || (cs && cs.getAttribute('data-app'));
    rotas = conf.rotas || null;
    base = String(conf.base || '').toLowerCase();
    if (base === '/' || base.indexOf('%') >= 0) base = '';
    if (base && base.charAt(base.length - 1) !== '/') base += '/';
    if (id) api.app(id);
    if (rotas) observarRotas();
  } catch (e) {}
})(window, document);
