// ORST — avisos e confirmações no visual do app (no lugar das janelas do navegador).
//   aviso('Digite o nome.')                    → mostra o aviso; fecha com OK, Esc ou toque fora
//   if (!await confirmar('Excluir?')) return;  → true se a pessoa confirmar
// Ações de excluir/remover ganham o botão vermelho automaticamente.
(function (w, d) {
  if (w.confirmar) return;
  var css = '' +
    '.orst-av-fundo{position:fixed;inset:0;z-index:2147483000;background:rgba(13,45,79,.45);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .15s}' +
    '.orst-av-fundo.on{opacity:1}' +
    '.orst-av{background:#fff;color:#1a1612;border-radius:14px;max-width:380px;width:100%;padding:22px 20px 16px;box-shadow:0 12px 40px rgba(13,45,79,.25);font-family:"DM Sans",system-ui,sans-serif;transform:translateY(8px);transition:transform .15s}' +
    '.orst-av-fundo.on .orst-av{transform:none}' +
    '.orst-av-msg{font-size:15px;line-height:1.5;margin:0 0 18px;white-space:pre-line;overflow-wrap:anywhere}' +
    '.orst-av-bts{display:flex;gap:10px;justify-content:flex-end}' +
    '.orst-av button{font:inherit;font-size:14px;font-weight:600;border-radius:9px;padding:10px 18px;cursor:pointer;border:1px solid rgba(26,22,18,.15);background:#f5f0e8;color:#3d3630;min-height:42px}' +
    '.orst-av button.ok{background:#0d2d4f;border-color:#0d2d4f;color:#fff}' +
    '.orst-av button.ok.perigo{background:#c94040;border-color:#c94040}' +
    '.orst-av button:focus-visible{outline:3px solid #c4a882;outline-offset:2px}' +
    '@media (prefers-color-scheme:dark){.orst-av{background:#1f1d1a;color:#f0ead8}.orst-av button{background:#2d2a26;color:#f0ead8;border-color:rgba(255,255,255,.15)}}';
  var estilo = d.createElement('style'); estilo.textContent = css;
  (d.head || d.documentElement).appendChild(estilo);

  var fila = Promise.resolve();
  function abrir(msg, comCancelar, textoOk) {
    var p = fila.then(function () {
      return new Promise(function (fim) {
        var antes = d.activeElement;
        var fundo = d.createElement('div'); fundo.className = 'orst-av-fundo';
        fundo.innerHTML = '<div class="orst-av" role="' + (comCancelar ? 'alertdialog' : 'alert') + '" aria-modal="true">' +
          '<p class="orst-av-msg"></p><div class="orst-av-bts">' +
          (comCancelar ? '<button type="button" class="nao">Cancelar</button>' : '') +
          '<button type="button" class="ok">' + (comCancelar ? 'Confirmar' : 'OK') + '</button></div></div>';
        fundo.querySelector('.orst-av-msg').textContent = String(msg == null ? '' : msg);
        var ok = fundo.querySelector('.ok'), nao = fundo.querySelector('.nao');
        if (textoOk) ok.textContent = textoOk;
        else if (comCancelar && /exclu|remov|apag|revog|desvincul|substitu/i.test(msg)) {
          ok.classList.add('perigo');
          ok.textContent = /desvincul/i.test(msg) ? 'Desvincular' : /revog/i.test(msg) ? 'Revogar' : /substitu/i.test(msg) ? 'Substituir' : /remov/i.test(msg) ? 'Remover' : 'Excluir';
        }
        function fechar(r) {
          d.removeEventListener('keydown', tecla, true);
          fundo.classList.remove('on');
          setTimeout(function () { fundo.remove(); }, 150);
          if (antes && antes.focus) try { antes.focus(); } catch (e) { /* ignora */ }
          fim(r);
        }
        function tecla(e) {
          if (e.key === 'Escape') { e.preventDefault(); fechar(false); }
          else if (e.key === 'Tab') { // mantém o foco dentro do aviso
            var bts = [nao, ok].filter(Boolean), i = bts.indexOf(d.activeElement);
            e.preventDefault(); bts[(i + (e.shiftKey ? bts.length - 1 : 1)) % bts.length].focus();
          }
        }
        ok.onclick = function () { fechar(true); };
        if (nao) nao.onclick = function () { fechar(false); };
        fundo.onclick = function (e) { if (e.target === fundo) fechar(false); };
        d.addEventListener('keydown', tecla, true);
        d.body.appendChild(fundo);
        requestAnimationFrame(function () { fundo.classList.add('on'); });
        (comCancelar && nao ? nao : ok).focus();
      });
    });
    fila = p.catch(function () {});
    return p;
  }
  w.aviso = function (msg) { return abrir(msg, false); };
  w.confirmar = function (msg, textoOk) { return abrir(msg, true, textoOk); };
})(window, document);
