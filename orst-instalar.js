/*!
 * ORST Instalar v1 — banner de instalação do app (PWA) padrão do ecossistema ORST.
 *
 * Mostra o jeito certo de instalar para cada aparelho e navegador:
 *  - Android (Chrome, Edge, Samsung): botão "Instalar" de um toque quando o navegador permite;
 *    senão, o passo a passo do menu do navegador (Chrome, Samsung Internet, Firefox).
 *  - iPhone e iPad (Safari, Chrome, Firefox, Edge): passo a passo de "Adicionar à Tela de Início".
 *  - Navegador de dentro do Instagram, Facebook, WhatsApp etc.: orienta a abrir no navegador
 *    (dali não é possível instalar) e oferece "Copiar link".
 *  - Computador: só aparece se o navegador oferecer a instalação.
 * Não aparece quando o app já está instalado/aberto como app.
 *
 * Uso (antes de </body>):
 *   <script>window.ORST_INSTALAR = { nome: 'ORST CAFÉ', icone: '/icon-192.png', cor: '#A85A32' }</script>
 *   <script src="/orst-instalar.js" defer></script>
 * Opções: nome, icone, cor (botão), fundo, texto, textoSuave, borda, distanciaInferior (px, ex.: barra
 * de navegação do app), diasOcultar (padrão 14), atraso (ms, padrão 2500), ocultarEm (lista de caminhos
 * em que não aparece, ex.: ['/', '/landing']), base (ex.: '%BASE_URL%'), chave (nome para lembrar o "agora não").
 * API: window.orstInstalar.abrir() abre as instruções (ex.: botão "Instalar app" num menu).
 */
(function (w, d) {
  if (w.orstInstalar) return;
  var C = w.ORST_INSTALAR || {};
  var nome = C.nome || d.title || 'App';
  var chave = 'orst_instalar_' + (C.chave || nome.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  var diasOcultar = C.diasOcultar == null ? 14 : C.diasOcultar;
  var cor = C.cor || '#0d2d4f', fundo = C.fundo || '#ffffff', texto = C.texto || '#1a1612',
      suave = C.textoSuave || '#6b6259', borda = C.borda || 'rgba(0,0,0,.08)';
  var promptEvt = w.__orstInstallPrompt || null, aberto = false, raiz = null;

  // ── Detecção ──────────────────────────────────────────────────────────────
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPadOS se diz "Mac"
  var android = /Android/i.test(ua);
  var celular = ios || android || /Mobi/i.test(ua);
  var dentroDeApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Twitter|LinkedInApp|TikTok|musical_ly|Snapchat|Pinterest|GSA\//i.test(ua)
    || (android && /; wv\)/.test(ua));
  var appNome = /Instagram/i.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : /WhatsApp/i.test(ua) ? 'WhatsApp'
    : /TikTok|musical_ly/i.test(ua) ? 'TikTok' : /GSA\//.test(ua) ? 'app do Google' : 'aplicativo';
  var nav = ios
    ? (/CriOS/.test(ua) ? 'chrome' : /FxiOS/.test(ua) ? 'firefox' : /EdgiOS/.test(ua) ? 'edge' : /OPiOS|OPT\//.test(ua) ? 'opera' : 'safari')
    : (/SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : /EdgA|Edg\//.test(ua) ? 'edge' : /OPR\/|Opera/.test(ua) ? 'opera' : 'chrome');
  var iosVer = (function () { var m = ua.match(/OS (\d+)_/); return m ? +m[1] : (/Version\/(\d+)/.test(ua) ? +RegExp.$1 : 0); })();

  function instalado() {
    try {
      return ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(function (m) { return w.matchMedia('(display-mode: ' + m + ')').matches; })
        || navigator.standalone === true;
    } catch (e) { return false; }
  }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function ocultadoRecente() { var t = +ls(chave); return t && Date.now() - t < diasOcultar * 864e5; }
  function caminhoOculto() {
    var base = String(C.base || ''); if (base.indexOf('%') >= 0) base = '';
    var p = location.pathname; if (base && base !== '/' && p.indexOf(base) === 0) p = p.slice(base.length - 1);
    p = p.replace(/\/+$/, '') || '/';
    return (C.ocultarEm || []).some(function (x) { return p === (x.replace(/\/+$/, '') || '/'); });
  }

  // ── Passo a passo por aparelho ────────────────────────────────────────────
  var SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  function passos() {
    if (dentroDeApp) {
      return { titulo: 'Abra no navegador para instalar', aviso: 'Você está no navegador do ' + appNome + ', que não permite instalar apps.',
        lista: ios
          ? ['Toque nos <b>três pontinhos (••• ou ⋯)</b> no canto da tela', 'Escolha <b>"Abrir no Safari"</b> ou <b>"Abrir no navegador"</b>', 'No Safari, toque em <b>Instalar</b> neste aviso de novo']
          : ['Toque nos <b>três pontinhos ⋮</b> no canto da tela', 'Escolha <b>"Abrir no Chrome"</b> ou <b>"Abrir no navegador"</b>', 'No Chrome, toque em <b>Instalar</b> neste aviso de novo'],
        copiar: true };
    }
    if (ios) {
      if (nav === 'safari') {
        var l = iosVer >= 26
          ? ['Toque nos <b>três pontinhos •••</b> na barra de baixo do Safari', 'Toque em <b>Compartilhar</b> ' + SHARE, 'Role e toque em <b>"Adicionar à Tela de Início"</b>', 'Deixe <b>"Abrir como App Web"</b> ligado e toque em <b>Adicionar</b>']
          : ['Toque em <b>Compartilhar</b> ' + SHARE + ' na barra do Safari', 'Role e toque em <b>"Adicionar à Tela de Início"</b>', 'Toque em <b>Adicionar</b>, no canto superior direito'];
        return { titulo: 'Instalar no ' + (/iPad|Macintosh/.test(ua) ? 'iPad' : 'iPhone'), lista: l };
      }
      if (nav === 'chrome') return { titulo: 'Instalar pelo Chrome', lista: ['Toque em <b>Compartilhar</b> ' + SHARE + ' ao lado do endereço, no alto da tela', 'Toque em <b>"Adicionar à Tela de Início"</b>', 'Toque em <b>Adicionar</b>'],
        aviso: iosVer && iosVer < 17 ? 'Se não aparecer a opção, abra este endereço no Safari.' : '' };
      return { titulo: 'Instalar no iPhone', lista: ['Abra o <b>menu</b> do navegador e toque em <b>Compartilhar</b> ' + SHARE, 'Toque em <b>"Adicionar à Tela de Início"</b>', 'Se não aparecer, abra este endereço no <b>Safari</b>'], copiar: true };
    }
    if (android) {
      if (nav === 'samsung') return { titulo: 'Instalar pelo Samsung Internet', lista: ['Toque no <b>menu ≡</b> na barra de baixo', 'Toque em <b>"Adicionar página a"</b>', 'Escolha <b>"Tela de início"</b>'] };
      if (nav === 'firefox') return { titulo: 'Instalar pelo Firefox', lista: ['Toque nos <b>três pontinhos ⋮</b>', 'Toque em <b>"Instalar"</b> ou <b>"Adicionar à tela inicial"</b>', 'Confirme em <b>Adicionar</b>'] };
      return { titulo: 'Instalar pelo navegador', lista: ['Toque nos <b>três pontinhos ⋮</b> no canto superior direito', 'Toque em <b>"Instalar app"</b> ou <b>"Adicionar à tela inicial"</b>', 'Confirme em <b>Instalar</b>'] };
    }
    return { titulo: 'Instalar no computador', lista: ['Clique no ícone de <b>instalar</b> na barra de endereço', 'Ou abra o menu do navegador e escolha <b>"Instalar ' + nome + '"</b>'] };
  }

  // ── Interface ─────────────────────────────────────────────────────────────
  function css() {
    if (d.getElementById('orst-instalar-css')) return;
    var s = d.createElement('style'); s.id = 'orst-instalar-css';
    s.textContent = '.oi-card{position:fixed;left:12px;right:12px;z-index:2147483000;max-width:420px;margin:0 auto;background:' + fundo + ';color:' + texto + ';border:1px solid ' + borda + ';border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.28);padding:14px;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:oi-sobe .3s ease-out}' +
      '@keyframes oi-sobe{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}' +
      '.oi-top{display:flex;align-items:center;gap:12px}.oi-top img{width:44px;height:44px;border-radius:11px;flex-shrink:0;object-fit:cover}' +
      '.oi-nm{font-weight:700;font-size:15px}.oi-sub{font-size:12px;color:' + suave + '}' +
      '.oi-x{margin-left:auto;background:none;border:none;color:' + suave + ';font-size:22px;line-height:1;padding:4px 6px;cursor:pointer}' +
      '.oi-bt{display:block;width:100%;margin-top:12px;border:none;border-radius:12px;padding:12px;font:600 14px inherit;font-family:inherit;cursor:pointer;background:' + cor + ';color:#fff}' +
      '.oi-bt2{display:block;width:100%;margin-top:6px;background:none;border:none;color:' + suave + ';font:12px inherit;font-family:inherit;padding:6px;cursor:pointer}' +
      '.oi-tt{font-weight:700;margin:12px 0 6px}.oi-av{font-size:12px;background:rgba(0,0,0,.05);border-radius:10px;padding:8px 10px;margin:8px 0;color:' + texto + '}' +
      '.oi-ol{list-style:none;margin:0;padding:0;counter-reset:p}.oi-ol li{counter-increment:p;display:flex;gap:10px;align-items:flex-start;padding:5px 0;font-size:13px}' +
      '.oi-ol li:before{content:counter(p);flex-shrink:0;width:22px;height:22px;border-radius:50%;background:' + cor + ';color:#fff;font:700 12px/22px sans-serif;text-align:center}' +
      '.oi-seta{position:fixed;z-index:2147483001;font-size:30px;color:' + cor + ';animation:oi-pula 1s infinite;pointer-events:none;text-shadow:0 2px 6px rgba(0,0,0,.3)}' +
      '@keyframes oi-pula{50%{transform:translateY(8px)}}';
    d.head.appendChild(s);
  }
  function fechar(lembrar) {
    if (raiz) { raiz.remove(); raiz = null; }
    var s = d.querySelector('.oi-seta'); if (s) s.remove();
    aberto = false;
    if (lembrar) ls(chave, String(Date.now()));
  }
  function montar(mostrarPassos) {
    fechar(false); css(); aberto = true;
    raiz = d.createElement('div'); raiz.className = 'oi-card'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'Instalar ' + nome);
    raiz.style.bottom = 'calc(' + (C.distanciaInferior || 12) + 'px + env(safe-area-inset-bottom))';
    var icone = C.icone ? '<img src="' + C.icone + '" alt="">' : '';
    var h = '<div class="oi-top">' + icone + '<div><div class="oi-nm">Instalar ' + nome + '</div><div class="oi-sub">Abre como app, mais rápido e direto da tela inicial</div></div><button class="oi-x" aria-label="Fechar">×</button></div>';
    if (promptEvt && !mostrarPassos) {
      h += '<button class="oi-bt" data-a="instalar">Instalar agora</button>';
    } else if (!mostrarPassos) {
      h += '<button class="oi-bt" data-a="passos">Como instalar</button>';
    } else {
      var p = passos();
      h += '<div class="oi-tt">' + p.titulo + '</div>' + (p.aviso ? '<div class="oi-av">' + p.aviso + '</div>' : '') +
        '<ol class="oi-ol">' + p.lista.map(function (x) { return '<li><span>' + x + '</span></li>'; }).join('') + '</ol>' +
        (p.copiar ? '<button class="oi-bt" data-a="copiar">Copiar link</button>' : '');
    }
    h += '<button class="oi-bt2" data-a="depois">Agora não</button>';
    raiz.innerHTML = h;
    raiz.addEventListener('click', function (e) {
      var a = (e.target.closest('[data-a]') || {}).getAttribute ? e.target.closest('[data-a]') : null;
      if (e.target.classList.contains('oi-x')) return fechar(true);
      if (!a) return;
      var acao = a.getAttribute('data-a');
      if (acao === 'depois') fechar(true);
      else if (acao === 'passos') montar(true);
      else if (acao === 'instalar') instalarNativo();
      else if (acao === 'copiar') copiar(a);
    });
    d.body.appendChild(raiz);
    // seta indicando a barra do Safari no iPhone (botão Compartilhar/••• fica embaixo)
    if (mostrarPassos && ios && nav === 'safari' && !dentroDeApp && !/iPad|Macintosh/.test(ua)) {
      var s = d.createElement('div'); s.className = 'oi-seta'; s.textContent = '↓';
      s.style.bottom = 'calc(4px + env(safe-area-inset-bottom))'; s.style.left = iosVer >= 26 ? 'auto' : '50%'; if (iosVer >= 26) s.style.right = '22px';
      d.body.appendChild(s);
    }
  }
  function copiar(bt) {
    var url = location.href;
    function ok() { bt.textContent = 'Link copiado ✓'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { w.prompt('Copie o link:', url); });
    else w.prompt('Copie o link:', url);
  }
  function instalarNativo() {
    if (!promptEvt) return montar(true);
    var e = promptEvt; promptEvt = null;
    try {
      e.prompt();
      e.userChoice.then(function (r) { if (r && r.outcome === 'accepted') fechar(false); else montar(false); }, function () { fechar(false); });
    } catch (x) { montar(true); }
  }

  // ── Quando mostrar ────────────────────────────────────────────────────────
  function podeMostrar() { return !instalado() && !ocultadoRecente() && !caminhoOculto() && ls(chave + '_ok') !== '1'; }
  function talvezMostrar() {
    if (aberto || !podeMostrar()) return;
    if (!celular && !promptEvt) return;         // computador: só com instalação disponível
    montar(false);
  }
  w.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); promptEvt = e;
    if (aberto && raiz && !raiz.querySelector('.oi-ol')) montar(false); // troca "Como instalar" por "Instalar agora"
  });
  w.addEventListener('appinstalled', function () { ls(chave + '_ok', '1'); fechar(false); });

  w.orstInstalar = {
    abrir: function () { if (instalado()) return; montar(!promptEvt); },
    fechar: function () { fechar(false); },
    instalado: instalado,
    info: function () { return { ios: ios, android: android, navegador: nav, dentroDeApp: dentroDeApp, versaoIOS: iosVer, celular: celular, promptDisponivel: !!promptEvt }; }
  };

  function iniciar() { setTimeout(talvezMostrar, C.atraso == null ? 2500 : C.atraso); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  // SPA: reavalia ao trocar de página (ex.: sair da landing para o app)
  ['pushState', 'replaceState'].forEach(function (m) {
    var o = history[m]; if (typeof o !== 'function') return;
    history[m] = function () { var r = o.apply(this, arguments); setTimeout(function () { if (aberto && caminhoOculto()) fechar(false); else if (!aberto) talvezMostrar(); }, 600); return r; };
  });
})(window, document);
