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
 * CÓPIAS AUTOMÁTICAS NA NUVEM (sem ocupar o PC): Finanças e Planner ganham uma cópia
 * por semana na sua conta (coleção hub_backup). Guarda as últimas 52 semanas (1 ano)
 * e mais uma cópia por mês durante 5 anos. Botão "☁ Cópias na nuvem" lista e restaura.
 *
 * Lembrete: uma vez por MÊS (numa sexta) aparece um aviso para baixar uma cópia e
 * guardar no Google Drive. Só no site oficial — no ambiente de teste não aparece.
 *
 * Guarde o arquivo numa pasta FORA de C:\Users\...\GitHub (ex.: Documentos\Backup ORST).
 */
(function (w) {
  var COLS_HUB = ['lancamentos', 'contas', 'categorias', 'parceladas', 'receber', 'apagar', 'investimentos', 'ativos', 'passivos',
    'eventos', 'habitos', 'treinos', 'sono', 'refeicoes', 'metas', 'orcamentos', 'planner', 'tarefas', 'notas', 'fixos', 'caixinhas', 'bancos-custom', 'metas-fin', 'metas-vida', 'orcamento'];
  var K_ULT = 'orst_bkp_ult', K_ADIAR = 'orst_bkp_adiar';

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function iso(d) { d = new Date(d); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function hoje() { return iso(new Date()); }
  function ultimaSexta() { var d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 2) % 7)); return iso(d); }
  function teste() { return !!(w.ORST_TESTE && w.ORST_TESTE.ativo); }
  function limpo(v) { return JSON.parse(JSON.stringify(v, function (k, x) { var o = this[k]; return o && typeof o.toDate === 'function' ? o.toDate().toISOString() : x; })); }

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
      aviso('💾 Backup baixado! Envie o arquivo para o Google Drive (pasta Backup ORST) e pode apagar do PC.');
    }).catch(function (e) {
      console.error('backup', e); alert('Não consegui fazer o backup agora: ' + (e && e.message || e) + '\nVerifique a internet e tente de novo.');
    }).then(function () { rodando = false; btns.forEach(function (b) { b.disabled = false; b.textContent = b.dataset.t || '💾 Backup de tudo'; }); });
  }

  // ---------- Lembrete de sexta ----------
  function dias(a, b) { return Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5); }
  function precisa() {
    if (teste()) return false;
    if (!(w.G && w.G.user)) return false;
    var ult = ls(K_ULT) || '', h = hoje();
    if (ult && dias(ult, h) < 30) return false;     // já baixou nos últimos 30 dias
    if (ls(K_ADIAR) === h) return false;           // "Hoje não"
    return new Date().getDay() === 5 || !ult || dias(ult, h) >= 37;   // numa sexta (ou se passou muito tempo)
  }
  function fecharLembrete() { var e = document.getElementById('orst-bkp-lembrete'); if (e) e.remove(); }
  function lembrete() {
    if (!precisa()) { fecharLembrete(); return; }
    if (document.getElementById('orst-bkp-lembrete')) return;
    var d = document.createElement('div'); d.id = 'orst-bkp-lembrete';
    d.setAttribute('style', 'position:fixed;right:16px;bottom:16px;left:auto;max-width:min(360px,calc(100vw - 32px));z-index:99999;background:#0d2d4f;color:#fff;' +
      'border-radius:12px;padding:14px 16px;box-shadow:0 8px 28px rgba(0,0,0,.3);font:14px/1.4 system-ui,sans-serif');
    var ult = ls(K_ULT);
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">📦 Cópia do mês para o Google Drive</div>' +
      '<div style="opacity:.85;margin-bottom:10px">' + 'As cópias semanais já ficam na nuvem sozinhas. Uma vez por mês, baixe uma cópia e guarde no Google Drive (não precisa deixar no PC). ' + (ult ? 'Última: ' + ult.split('-').reverse().join('/') + '.' : '') + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="orst-bkp-btn" style="font:inherit;font-weight:700;background:#c9a96e;color:#0d2d4f;border:0;border-radius:8px;padding:7px 12px;cursor:pointer">💾 Baixar backup agora</button>' +
      '<button type="button" data-adiar style="font:inherit;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:7px 12px;cursor:pointer">Hoje não</button></div>';
    d.querySelector('.orst-bkp-btn').onclick = baixar;
    d.querySelector('[data-adiar]').onclick = function () { ls(K_ADIAR, hoje()); fecharLembrete(); };
    document.body.appendChild(d);
  }
  setTimeout(lembrete, 4000); setInterval(lembrete, 60000);


  // ---------- Cópias automáticas na nuvem (Finanças e Planner) ----------
  var SEMANAS = 52, MESES = 60, PARTE = 700000;
  function colB() { return w.db.collection('users').doc(w.G.user.uid).collection('hub_backup'); }
  function segunda() { var d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }
  function ser(v) { return JSON.stringify(v, function (k, x) { var o = this[k]; return o && typeof o.toMillis === 'function' ? { __ts: o.toMillis() } : x; }); }
  function des(t) { return JSON.parse(t, function (k, x) { return x && typeof x === 'object' && typeof x.__ts === 'number' && Object.keys(x).length === 1 ? w.firebase.firestore.Timestamp.fromMillis(x.__ts) : x; }); }
  function gz(txt) {
    if (!w.CompressionStream) return Promise.resolve({ gz: false, data: txt });
    var cs = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(cs).arrayBuffer().then(function (buf) { var b = new Uint8Array(buf), s = '', i; for (i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return { gz: true, data: btoa(s) }; });
  }
  function ungz(o) {
    if (!o.gz) return Promise.resolve(o.data);
    var bin = atob(o.data), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  function lerTudo() {
    var ref = w.db.collection('users').doc(w.G.user.uid), out = {};
    return Promise.all(COLS_HUB.map(function (c) {
      return ref.collection(c).get().then(function (q) { if (q.size) { out[c] = {}; q.forEach(function (d) { out[c][d.id] = d.data(); }); } }).catch(function () {});
    })).then(function () { return out; });
  }
  function gravarCopia(rotulo, tipo) {
    return lerTudo().then(function (dados) {
      var n = 0; Object.keys(dados).forEach(function (c) { n += Object.keys(dados[c]).length; });
      var txt = ser({ v: 1, criadoEm: new Date().toISOString(), dados: dados });
      return gz(txt).then(function (o) {
        var tot = Math.max(1, Math.ceil(o.data.length / PARTE)), b = w.db.batch(), col = colB();
        for (var i = 0; i < tot; i++) b.set(col.doc(rotulo + '_' + i), { d: rotulo, tipo: tipo, parte: i, total: tot, gz: o.gz, tam: txt.length, itens: n,
          data: o.data.slice(i * PARTE, (i + 1) * PARTE), _ts: w.firebase.firestore.FieldValue.serverTimestamp() });
        return b.commit();
      });
    });
  }
  function listar() {
    return colB().get().then(function (q) {
      var m = {}; q.forEach(function (d) { var x = d.data(); (m[x.d] = m[x.d] || { d: x.d, tipo: x.tipo, total: x.total, tam: x.tam, itens: x.itens, ps: [], refs: [] }).ps[x.parte] = x; m[x.d].refs.push(d.ref); });
      return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { function ms(x) { return x.ps[0] && x.ps[0]._ts && typeof x.ps[0]._ts.toMillis === 'function' ? x.ps[0]._ts.toMillis() : 0; } return (ms(b) - ms(a)) || (a.d < b.d ? 1 : -1); });
    });
  }
  function limpar(L) {
    var sem = L.filter(function (b) { return b.tipo === 'semana'; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    var fica = {}, meses = {};
    sem.slice(0, SEMANAS).forEach(function (b) { fica[b.d] = 1; });
    sem.slice().reverse().forEach(function (b) { var m = b.d.slice(2, 9); if (!meses[m]) meses[m] = b.d; });
    Object.keys(meses).sort().reverse().slice(0, MESES).forEach(function (m) { fica[meses[m]] = 1; });
    var outros = L.filter(function (b) { return b.tipo !== 'semana'; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    outros.slice(0, 20).forEach(function (b) { fica[b.d] = 1; });   // cópias manuais e "antes de restaurar": as 20 mais novas
    var bt = w.db.batch(), n = 0;
    L.forEach(function (b) { if (!fica[b.d]) b.refs.forEach(function (r) { if (n < 450) { bt.delete(r); n++; } }); });
    return n ? bt.commit() : Promise.resolve();
  }
  function lerCopia(b) {
    if (b.ps.filter(Boolean).length !== b.total) return Promise.reject(new Error('Cópia incompleta'));
    return ungz({ gz: b.ps[0].gz, data: b.ps.map(function (p) { return p.data; }).join('') }).then(des);
  }
  var autoFeito = false;
  function automatico() {
    if (autoFeito || teste() || !w.db || !(w.G && w.G.user)) return;
    var id = 'S-' + segunda(), k = 'orst_hubbkp_' + w.G.user.uid;
    if (ls(k) === id) { autoFeito = true; return; }
    autoFeito = true;
    colB().doc(id + '_0').get().then(function (d) {
      if (d.exists) return;
      return gravarCopia(id, 'semana').then(function () { return listar(); }).then(limpar);
    }).then(function () { ls(k, id); }).catch(function (e) { autoFeito = false; console.warn('cópia automática', e); });
  }
  setTimeout(automatico, 8000); setInterval(automatico, 10 * 60000);

  function fmtD(b) { var t = b.ps[0] && b.ps[0]._ts && typeof b.ps[0]._ts.toDate === 'function' ? b.ps[0]._ts.toDate() : null; return t ? t.toLocaleDateString('pt-BR') + ' ' + t.toTimeString().slice(0, 5) : b.d; }
  function nomeTipo(b) { return b.tipo === 'semana' ? 'Automática da semana' : b.tipo === 'antes' ? 'Antes de restaurar' : 'Feita por você'; }
  function janela(html) {
    var ov = document.getElementById('orst-bkp-ov');
    if (!ov) { ov = document.createElement('div'); ov.id = 'orst-bkp-ov'; ov.className = 'modal-ov'; ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('open'); }; document.body.appendChild(ov); }
    ov.innerHTML = '<div class="modal" style="width:560px">' + html + '</div>'; ov.classList.add('open'); return ov;
  }
  function nuvem() {
    if (!w.db || !(w.G && w.G.user)) { alert('Entre na sua conta no Hub.'); return; }
    var topo = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px"><div><div style="font-size:16px;font-weight:600">☁ Cópias na nuvem — Finanças e Planner</div>' +
      '<div style="font-size:12px;opacity:.7">Uma cópia automática por semana. Guarda 1 ano de semanas e 1 cópia por mês durante 5 anos. Não ocupa espaço no seu PC.' +
      ' (A Gestão de Implantação tem as cópias dela em Dados e backup.)</div></div><button type="button" class="btn btn-sm" data-x>Fechar</button></div>' +
      '<div style="margin-bottom:10px"><button type="button" class="btn btn-p btn-sm" data-agora' + (teste() ? ' disabled title="No teste nada é gravado na nuvem"' : '') + '>Fazer uma cópia agora</button></div>';
    var ov = janela(topo + '<div data-l style="font-size:13px;opacity:.7">Carregando…</div>');
    ov.querySelector('[data-x]').onclick = function () { ov.classList.remove('open'); };
    ov.querySelector('[data-agora]').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Copiando…';
      var t = new Date(), r = 'U-' + hoje() + '-' + t.toTimeString().slice(0, 5).replace(':', 'h');
      gravarCopia(r, 'manual').then(function () { aviso('☁ Cópia feita na nuvem'); nuvem(); }).catch(function (e) { alert('Não consegui fazer a cópia: ' + e.message); b.disabled = false; b.textContent = 'Fazer uma cópia agora'; }); };
    listar().then(function (L) {
      w._orstBk = L;
      ov.querySelector('[data-l]').outerHTML = L.length ? '<div>' + L.map(function (b, i) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid rgba(128,128,128,.25)"><div><div style="font-weight:600;font-size:13px">' + fmtD(b) + '</div>' +
          '<div style="font-size:11px;opacity:.7">' + nomeTipo(b) + (b.itens != null ? ' · ' + b.itens + ' itens' : '') + '</div></div>' +
          '<button type="button" class="btn btn-sm" onclick="ORST_BACKUP.restaurar(' + i + ')"' + (teste() ? ' disabled' : '') + '>Restaurar</button></div>';
      }).join('') + '</div>' : '<div style="font-size:13px;opacity:.7">Ainda não há cópias. A primeira é feita automaticamente esta semana (ou clique em "Fazer uma cópia agora").</div>';
    }).catch(function (e) { var l = ov.querySelector('[data-l]'); if (l) l.textContent = 'Não consegui ler as cópias: ' + e.message; });
  }
  function restaurar(i) {
    var b = (w._orstBk || [])[i]; if (!b) return;
    if (!confirm('Voltar Finanças e Planner para a cópia de ' + fmtD(b) + '?\n\nAntes eu guardo uma cópia de como está agora (dá para desfazer).')) return;
    var ref = w.db.collection('users').doc(w.G.user.uid);
    janela('<div style="padding:10px 0;font-size:14px">⏳ Restaurando… não feche esta página.</div>');
    var r = 'A-' + hoje() + '-' + new Date().toTimeString().slice(0, 5).replace(':', 'h');
    gravarCopia(r, 'antes').then(function () { return lerCopia(b); }).then(function (cp) {
      var dados = cp.dados || {}, ops = [];
      return Promise.all(COLS_HUB.map(function (c) {
        return ref.collection(c).get().then(function (q) {
          var alvo = dados[c] || {};
          q.forEach(function (d) { if (!(d.id in alvo)) ops.push(['del', ref.collection(c).doc(d.id)]); });
          Object.keys(alvo).forEach(function (id) { ops.push(['set', ref.collection(c).doc(id), alvo[id]]); });
        });
      })).then(function () {
        var p = Promise.resolve();
        for (var j = 0; j < ops.length; j += 400) (function (lote) {
          p = p.then(function () { var bt = w.db.batch(); lote.forEach(function (o) { if (o[0] === 'del') bt.delete(o[1]); else bt.set(o[1], o[2]); }); return bt.commit(); });
        })(ops.slice(j, j + 400));
        return p;
      });
    }).then(function () { alert('Pronto! Finanças e Planner voltaram para a cópia de ' + fmtD(b) + '. A página vai recarregar.'); location.reload(); })
      .catch(function (e) { console.error(e); alert('Não consegui restaurar: ' + e.message + '\nSeus dados não foram apagados; a cópia de antes ficou guardada.'); var ov = document.getElementById('orst-bkp-ov'); if (ov) ov.classList.remove('open'); });
  }
  w.ORST_BACKUP = { baixar: baixar, lembrete: lembrete, nuvem: nuvem, restaurar: restaurar, automatico: automatico, _ultimaSexta: ultimaSexta, _montarImpl: montarImpl, _ser: ser, _des: des, _gz: gz, _ungz: ungz, _limpar: limpar };
})(window);
