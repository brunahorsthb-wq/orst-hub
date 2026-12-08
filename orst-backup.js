/*
 * ORST — BACKUP DE TUDO (no Hub)
 *
 * Botão "💾 Backup de tudo": baixa UM arquivo com os dados da sua conta:
 *   - Gestão de Implantação e TI (Centrão e ORST) — no mesmo formato do
 *     "Baixar arquivo (JSON)" do app, então dá para restaurar por lá (Dados → Importar);
 *   - Finanças e Planner (todas as listas da sua conta);
 *   - seu perfil e as preferências deste aparelho.
 * Fotos e arquivos das implantações NÃO entram (são grandes e já ficam na nuvem).
 *
 * Lembrete: toda SEXTA-FEIRA aparece um aviso no Hub até você baixar o backup da
 * semana. Só no site oficial — no ambiente de teste não aparece.
 *
 * Guarde o arquivo numa pasta FORA de C:\Users\...\GitHub (ex.: Documentos\Backup ORST).
 */
(function (w) {
  var COLS_HUB = ['lancamentos', 'contas', 'categorias', 'parceladas', 'receber', 'apagar', 'investimentos', 'ativos', 'passivos',
    'eventos', 'habitos', 'treinos', 'sono', 'refeicoes', 'metas', 'orcamentos', 'planner', 'tarefas', 'notas'];
  var K_ULT = 'orst_bkp_ult', K_ADIAR = 'orst_bkp_adiar';

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function iso(d) { d = new Date(d); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function hoje() { return iso(new Date()); }
  function ultimaSexta() { var d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 2) % 7)); return iso(d); }
  function teste() { return !!(w.ORST_TESTE && w.ORST_TESTE.ativo); }
  function limpo(v) { return JSON.parse(JSON.stringify(v, function (k, x) { return x && typeof x.toDate === 'function' ? x.toDate().toISOString() : x; })); }

  // Remonta a Gestão de Implantação a partir das partes salvas na nuvem (igual ao app)
  function montarImpl(snap) {
    var docs = {}, meta = null, velho = null;
    snap.forEach(function (d) { if (d.id === 'meta4') meta = d.data(); else if (d.id === 'estado3') velho = d.data(); else if (d.id.indexOf('p_') === 0) docs[d.id] = d.data().json; });
    if (meta) {
      var st = {}, g = {};
      Object.keys(docs).forEach(function (id) { var m = id.match(/^p_(.+)_(\d+)$/); if (m) (g[m[1]] = g[m[1]] || [])[+m[2]] = docs[id]; });
      Object.keys(meta.partes || {}).forEach(function (k) {
        var n = meta.partes[k], p = g[k] || [];
        for (var i = 0; i < n; i++) if (typeof p[i] !== 'string') throw new Error('Parte faltando na Gestão de Implantação: ' + k);
        var v = JSON.parse(p.slice(0, n).join('')); if (k === '_base') Object.assign(st, v); else st[k] = v;
      });
      return st;
    }
    if (velho && velho.json) return JSON.parse(velho.json);
    return null;
  }

  function aviso(t) { if (typeof w.toast === 'function') { try { w.toast(t); return; } catch (e) {} } alert(t); }

  var rodando = false;
  function baixar() {
    var db = w.db, u = w.G && w.G.user;
    if (!db || !u) { alert('Entre na sua conta no Hub para fazer o backup.'); return; }
    if (rodando) return; rodando = true;
    var btns = document.querySelectorAll('.orst-bkp-btn'); btns.forEach(function (b) { b.disabled = true; b.dataset.t = b.textContent; b.textContent = '⏳ Juntando os dados…'; });
    var ref = db.collection('users').doc(u.uid), out = { tipo: 'backup-orst', versao: 1, criadoEm: new Date().toISOString(), conta: u.email || '', apps: {} };
    var tarefas = [
      ref.get().then(function (d) { out.perfil = d.exists ? limpo(d.data()) : null; }),
      ref.collection('implantacao').get().then(function (q) { out.apps.implantacao = montarImpl(q); })
    ].concat(COLS_HUB.map(function (c) {
      return ref.collection(c).get().then(function (q) {
        if (q.size) out.apps[c] = q.docs.map(function (d) { return Object.assign({ id: d.id }, limpo(d.data())); });
      }).catch(function () {});
    }));
    Promise.all(tarefas).then(function () {
      var loc = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); loc[k] = localStorage.getItem(k); } } catch (e) {}
      out.aparelho = loc;
      var resumo = {}; Object.keys(out.apps).forEach(function (k) { var v = out.apps[k]; resumo[k] = Array.isArray(v) ? v.length : (v ? 'ok' : 'vazio'); });
      out.resumo = resumo;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
      a.download = 'backup-ORST-' + hoje() + (teste() ? '-TESTE' : '') + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      if (!teste()) ls(K_ULT, hoje());
      fecharLembrete();
      aviso('💾 Backup baixado! Guarde em Documentos\\Backup ORST (fora da pasta do GitHub).');
    }).catch(function (e) {
      console.error('backup', e); alert('Não consegui fazer o backup agora: ' + (e && e.message || e) + '\nVerifique a internet e tente de novo.');
    }).then(function () { rodando = false; btns.forEach(function (b) { b.disabled = false; b.textContent = b.dataset.t || '💾 Backup de tudo'; }); });
  }

  // ---------- Lembrete de sexta ----------
  function precisa() {
    if (teste()) return false;
    if (!(w.G && w.G.user)) return false;
    var sx = ultimaSexta();
    if ((ls(K_ULT) || '') >= sx) return false;     // já fez desde a última sexta
    if (ls(K_ADIAR) === hoje()) return false;      // "Hoje não"
    return true;
  }
  function fecharLembrete() { var e = document.getElementById('orst-bkp-lembrete'); if (e) e.remove(); }
  function lembrete() {
    if (!precisa()) { fecharLembrete(); return; }
    if (document.getElementById('orst-bkp-lembrete')) return;
    var d = document.createElement('div'); d.id = 'orst-bkp-lembrete';
    d.setAttribute('style', 'position:fixed;right:16px;bottom:16px;left:auto;max-width:min(360px,calc(100vw - 32px));z-index:99999;background:#0d2d4f;color:#fff;' +
      'border-radius:12px;padding:14px 16px;box-shadow:0 8px 28px rgba(0,0,0,.3);font:14px/1.4 system-ui,sans-serif');
    var ult = ls(K_ULT);
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">📦 Sexta é dia de backup</div>' +
      '<div style="opacity:.85;margin-bottom:10px">' + (ult ? 'Último backup: ' + ult.split('-').reverse().join('/') : 'Você ainda não baixou nenhum backup neste aparelho.') + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="orst-bkp-btn" style="font:inherit;font-weight:700;background:#c9a96e;color:#0d2d4f;border:0;border-radius:8px;padding:7px 12px;cursor:pointer">💾 Baixar backup agora</button>' +
      '<button type="button" data-adiar style="font:inherit;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:7px 12px;cursor:pointer">Hoje não</button></div>';
    d.querySelector('.orst-bkp-btn').onclick = baixar;
    d.querySelector('[data-adiar]').onclick = function () { ls(K_ADIAR, hoje()); fecharLembrete(); };
    document.body.appendChild(d);
  }
  setTimeout(lembrete, 4000); setInterval(lembrete, 60000);

  w.ORST_BACKUP = { baixar: baixar, lembrete: lembrete, _ultimaSexta: ultimaSexta, _montarImpl: montarImpl };
})(window);
