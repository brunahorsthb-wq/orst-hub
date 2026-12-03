// ORST — primeiro acesso guiado em 3 passos (aparece uma vez por pessoa).
//   orstGuia.abrir({ passos: [{ titulo, texto, botao, acao }], aoFechar })
// Cada passo pode ter um botão de ação (ex.: "Fazer meu primeiro lançamento"),
// que fecha o guia e executa a ação.
(function (w, d) {
  if (w.orstGuia) return;
  var css = '' +
    '.orst-gu-fundo{position:fixed;inset:0;z-index:2147482000;background:rgba(13,45,79,.5);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .2s}' +
    '.orst-gu-fundo.on{opacity:1}' +
    '.orst-gu{background:#fff;color:#1a1612;border-radius:16px;max-width:400px;width:100%;padding:24px 22px 18px;box-shadow:0 16px 48px rgba(13,45,79,.3);font-family:"DM Sans",system-ui,sans-serif}' +
    '.orst-gu-n{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#a8884f;margin:0 0 6px}' +
    '.orst-gu h3{font-family:"Cormorant Garamond",Georgia,serif;font-size:26px;font-weight:500;margin:0 0 10px;color:#0d2d4f;line-height:1.15}' +
    '.orst-gu p{font-size:15px;line-height:1.6;margin:0 0 16px;color:#3d3630}' +
    '.orst-gu-pontos{display:flex;gap:6px;margin:0 0 16px}' +
    '.orst-gu-pontos i{width:8px;height:8px;border-radius:50%;background:rgba(13,45,79,.18)}' +
    '.orst-gu-pontos i.on{background:#0d2d4f;width:22px;border-radius:8px}' +
    '.orst-gu button{font:inherit;font-size:14px;font-weight:600;border-radius:10px;padding:11px 16px;cursor:pointer;border:1px solid rgba(26,22,18,.15);background:#f5f0e8;color:#3d3630;min-height:44px}' +
    '.orst-gu button.p{background:#0d2d4f;border-color:#0d2d4f;color:#fff}' +
    '.orst-gu button.acao{width:100%;margin:0 0 14px;background:#c4a882;border-color:#c4a882;color:#1a1612}' +
    '.orst-gu button.pular{background:none;border:none;color:#6b6259;padding:11px 4px;font-weight:500}' +
    '.orst-gu-bts{display:flex;gap:8px;align-items:center}' +
    '.orst-gu-bts .esp{flex:1}' +
    '.orst-gu button:focus-visible{outline:3px solid #c4a882;outline-offset:2px}' +
    '@media (prefers-color-scheme:dark){.orst-gu{background:#1f1d1a;color:#f0ead8}.orst-gu h3{color:#f0ead8}.orst-gu p{color:#d8d0c0}.orst-gu button{background:#2d2a26;color:#f0ead8;border-color:rgba(255,255,255,.15)}.orst-gu button.p{background:#c4a882;border-color:#c4a882;color:#1a1612}.orst-gu-pontos i{background:rgba(255,255,255,.2)}.orst-gu-pontos i.on{background:#c4a882}}';

  function abrir(op) {
    var passos = op.passos || [], i = 0, fechado = false;
    if (!passos.length) return;
    if (!d.getElementById('orst-gu-css')) {
      var st = d.createElement('style'); st.id = 'orst-gu-css'; st.textContent = css;
      (d.head || d.documentElement).appendChild(st);
    }
    var fundo = d.createElement('div'); fundo.className = 'orst-gu-fundo';
    fundo.innerHTML = '<div class="orst-gu" role="dialog" aria-modal="true" aria-labelledby="orst-gu-t">' +
      '<p class="orst-gu-n"></p><h3 id="orst-gu-t"></h3><p class="orst-gu-txt"></p>' +
      '<button type="button" class="acao"></button><div class="orst-gu-pontos"></div>' +
      '<div class="orst-gu-bts"><button type="button" class="pular">Pular</button><span class="esp"></span>' +
      '<button type="button" class="voltar">Voltar</button><button type="button" class="p prox"></button></div></div>';
    var q = function (s) { return fundo.querySelector(s); };
    function fechar(depois) {
      if (fechado) return; fechado = true;
      d.removeEventListener('keydown', tecla, true);
      fundo.classList.remove('on');
      setTimeout(function () { fundo.remove(); }, 200);
      if (op.aoFechar) try { op.aoFechar(); } catch (e) { /* ignora */ }
      if (depois) setTimeout(depois, 220);
    }
    function mostrar() {
      var p = passos[i];
      q('.orst-gu-n').textContent = 'Passo ' + (i + 1) + ' de ' + passos.length;
      q('h3').textContent = p.titulo;
      q('.orst-gu-txt').textContent = p.texto;
      var ac = q('.acao');
      ac.style.display = p.botao ? '' : 'none';
      ac.textContent = p.botao || '';
      q('.orst-gu-pontos').innerHTML = passos.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('');
      q('.voltar').style.display = i ? '' : 'none';
      q('.prox').textContent = i === passos.length - 1 ? 'Começar' : 'Próximo';
      q('.pular').style.visibility = i === passos.length - 1 ? 'hidden' : 'visible';
      q('.prox').focus();
    }
    function tecla(e) {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); }
      else if (e.key === 'Tab') {
        var bts = Array.prototype.filter.call(fundo.querySelectorAll('button'), function (b) { return b.offsetParent && b.style.visibility !== 'hidden'; });
        var k = bts.indexOf(d.activeElement); e.preventDefault();
        bts[(k + (e.shiftKey ? bts.length - 1 : 1)) % bts.length].focus();
      }
    }
    q('.pular').onclick = function () { fechar(); };
    q('.voltar').onclick = function () { if (i) { i--; mostrar(); } };
    q('.prox').onclick = function () { if (i < passos.length - 1) { i++; mostrar(); } else fechar(); };
    q('.acao').onclick = function () { fechar(passos[i].acao); };
    d.addEventListener('keydown', tecla, true);
    d.body.appendChild(fundo);
    mostrar();
    requestAnimationFrame(function () { fundo.classList.add('on'); });
  }
  w.orstGuia = { abrir: abrir };
})(window, document);
