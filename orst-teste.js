/* (v75)
 * ORST — MODO TESTE
 *
 * Liga sozinho quando o app abre:
 *   - no seu PC (http://localhost:5500, pelo "ABRIR TESTE.bat");
 *   - no site de teste online (endereço com "--teste", ex.: orst-hub--teste-xxxx.web.app).
 * No site oficial (orst-hub.web.app / github.io) não faz NADA.
 *
 * No modo teste:
 *   - aparece uma faixa vermelha "AMBIENTE DE TESTE" no topo;
 *   - o app LÊ os seus dados oficiais da nuvem, mas NÃO GRAVA nada na nuvem
 *     (tudo que você mudar fica só neste navegador, para testar à vontade);
 *   - a medição de uso (Usabilidade) fica desligada;
 *   - o app não fica guardado em cache (sempre abre a versão mais nova dos arquivos);
 *   - botão "Recomeçar com os dados oficiais" apaga as mudanças de teste.
 */
(function (w) {
  var h = (w.location && w.location.hostname) || '';
  var TESTE = h === 'localhost' || h.indexOf('--teste') >= 0;
  w.ORST_TESTE = { ativo: TESTE, travar: function () {} };
  if (!TESTE) return;

  try { localStorage.setItem('orst_t_off', '1'); } catch (e) {}

  // Sem service worker no teste (senão o navegador mostra arquivos antigos)
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.resolve({}); };
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
    }
    if (w.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); });
  } catch (e) {}

  // Firestore: leitura normal, gravação desligada
  var travado = false;
  function travar() {
    if (travado) return true;
    var fb = w.firebase, fs = fb && fb.firestore;
    if (!fs || !fs.DocumentReference) return false;
    var ok = function () { return Promise.resolve(); };
    var P = fs.DocumentReference.prototype;
    P.set = ok; P.update = ok; P.delete = ok;
    fs.CollectionReference.prototype.add = function () { return Promise.resolve(this.doc()); };
    var B = fs.WriteBatch.prototype;
    B.set = B.update = B.delete = function () { return this; };
    B.commit = ok;
    fs.Firestore.prototype.runTransaction = function (fn) {
      var t = { get: function (r) { return r.get(); }, set: function () { return t; }, update: function () { return t; }, delete: function () { return t; } };
      return Promise.resolve().then(function () { return fn(t); });
    };
    travado = true;
    console.log('[ORST TESTE] Gravação na nuvem desligada.');
    return true;
  }
  w.ORST_TESTE.travar = travar;
  travar();

  function recomecar() {
    if (!confirm('Apagar as mudanças feitas no TESTE e voltar a ver os dados oficiais da nuvem?\n\n(Os dados oficiais não são alterados.)')) return;
    try {
      var guardar = {};
      // mantém só o que não é dado do app (nada por enquanto)
      localStorage.clear(); sessionStorage.clear();
      for (var k in guardar) localStorage.setItem(k, guardar[k]);
      localStorage.setItem('orst_t_off', '1');
    } catch (e) {}
    location.reload();
  }
  w.ORST_TESTE.recomecar = recomecar;

  function faixa() {
    if (document.getElementById('orst-teste-faixa')) return;
    var d = document.createElement('div');
    d.id = 'orst-teste-faixa';
    d.setAttribute('style', 'position:sticky;top:0;left:0;right:0;z-index:2147483000;background:#c62828;color:#fff;' +
      'font:600 13px/1.3 system-ui,sans-serif;padding:6px 10px;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center');
    d.innerHTML = '<span>🧪 ' + (h === 'localhost' ? 'TESTE NO SEU PC' : 'AMBIENTE DE TESTE') +
      ' — nada aqui é gravado na nuvem</span>' +
      '<button type="button" style="font:inherit;font-weight:600;background:#fff;color:#c62828;border:0;border-radius:6px;padding:3px 10px;cursor:pointer">Recomeçar com os dados oficiais</button>';
    d.querySelector('button').onclick = recomecar;
    document.body.insertBefore(d, document.body.firstChild);
  }
  // Barra da janela (PWA) e aba do navegador em vermelho + título com 🧪
  var VERM = '#c62828', pintando = false;
  function pintar() {
    if (pintando) return; pintando = true;
    try {
      var ms = document.querySelectorAll('meta[name="theme-color"]');
      if (!ms.length && document.head) { var m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); ms = [m]; }
      for (var i = 0; i < ms.length; i++) if (ms[i].getAttribute('content') !== VERM) ms[i].setAttribute('content', VERM);
      if (document.title.indexOf('🧪 TESTE') !== 0) document.title = '🧪 TESTE · ' + document.title;
    } catch (e) {}
    pintando = false;
  }
  pintar();
  // App instalado (PWA) do teste: nome "ORST Hub TESTE", ícone e tela de abertura vermelhos
  try {
    var ls = document.querySelectorAll('link[rel="manifest"]');
    for (var j = 0; j < ls.length; j++) ls[j].setAttribute('href', 'manifest-teste.json');
    var ics = document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]');
    for (var k = 0; k < ics.length; k++) { ics[k].setAttribute('href', 'icon-192-teste.png'); ics[k].removeAttribute('type'); }
  } catch (e) {}
  try { new MutationObserver(pintar).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['content'], characterData: true }); } catch (e) {}
  setInterval(pintar, 3000);
  if (document.body) faixa(); else document.addEventListener('DOMContentLoaded', faixa);
})(window);
