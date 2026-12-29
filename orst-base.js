/*
 * ORST — BASE COMUM do Hub (index.html), do Finanças (financas.html) e do Planner (planner.html).
 * Versão oficial no repositório orst-hub; os outros usam esta mesma, sem copiar.
 * Tem: conexão e login, DB, dados do usuário, janelas (openM/closeM), datas e troca de sistema (goSis).
 *
 * Ordem na página: orst-firebase.js → orst-teste.js → orst-base.js → código do sistema.
 * Cada página define:
 *   aoEntrar()        roda uma vez, depois do login
 *   aoAbrirSis(nome)  roda quando um sistema DESTA página é aberto
 * Quem não está logado vai para o index.html (única tela de login) e volta depois de entrar.
 */

// =====================================================
// FIREBASE CONFIG \u2014 orst-hub (novo projeto)
// =====================================================
var FB_CONFIG = {
  apiKey:            "AIzaSyDckc-dqMWclEyy5VD1e9atvA1Q-kHPaqk",
  authDomain:        "orst-hub.firebaseapp.com",
  projectId:         "orst-hub",
  storageBucket:     "orst-hub.firebasestorage.app",
  messagingSenderId: "1006455236726",
  appId:             "1:1006455236726:web:b5c2e333e96648006c9757"
};

firebase.initializeApp(FB_CONFIG);
var auth = firebase.auth();
var db   = firebase.firestore();

// =====================================================
// ESTADO GLOBAL
// =====================================================
var G = { user: null, role: 'free', name: '', avatarUrl: '' };

// =====================================================
// DB HELPERS
// =====================================================
function userCol(col) {
  return db.collection('users').doc(G.user.uid).collection(col);
}

var DB = {
  save: function(col, data) {
    return userCol(col).add(Object.assign({}, data, {
      _ts: firebase.firestore.FieldValue.serverTimestamp()
    })).then(function(ref) { return ref.id; }).catch(function(e) {
      console.error('DB.save', col, e); return null;
    });
  },
  getAll: function(col, orderField) {
    var q = userCol(col);
    if (orderField) q = q.orderBy(orderField, 'desc');
    return q.get().then(function(snap) {
      return snap.docs.map(function(d) {
        return Object.assign({ id: d.id }, d.data());
      });
    }).catch(function(e) { console.error('DB.getAll', col, e); return []; });
  },
  delete: function(col, id) {
    return userCol(col).doc(id).delete()
      .then(function() { return true; })
      .catch(function(e) { console.error('DB.delete', e); return false; });
  },
  update: function(col, id, data) {
    return userCol(col).doc(id).update(data)
      .then(function() { return true; })
      .catch(function(e) { console.error('DB.update', e); return false; });
  },
  getUser: function(uid) {
    return db.collection('users').doc(uid).get()
      .then(function(snap) { return snap.exists ? snap.data() : null; });
  },
  setUser: function(uid, data) {
    return db.collection('users').doc(uid).set(data, { merge: true });
  },
  getAllUsers: function() {
    return db.collection('users').get()
      .then(function(snap) {
        return snap.docs.map(function(d) {
          return Object.assign({ uid: d.id }, d.data());
        });
      });
  },
  updateRole: function(uid, role) {
    return db.collection('users').doc(uid).update({ role: role });
  }
};

// =====================================================
// AUTH LISTENER
// =====================================================
auth.onAuthStateChanged(function(user) {
  if (user) {
    G.user = user;
    DB.getUser(user.uid).then(function(ud) {
      if (ud) {
        G.role      = ud.role || 'free';
        G.finReservas2 = Array.isArray(ud.finReservas2) ? ud.finReservas2 : null;
        G.finSemTransf = typeof ud.finSemTransf==='boolean' ? ud.finSemTransf : undefined;
        G.name      = ud.name || user.displayName || user.email.split('@')[0];
        G.avatarUrl = ud.avatarUrl || '';
        G.guiaNovo  = !ud.guiaVisto && !!ud.createdAt && (Date.now() - new Date(ud.createdAt).getTime()) < 14*864e5;
      } else {
        var name = user.displayName || user.email.split('@')[0];
        G.role = 'free'; G.name = name; G.guiaNovo = true;
        DB.setUser(user.uid, {
          email: user.email, name: name, role: 'free',
          avatarUrl: '', createdAt: new Date().toISOString()
        });
      }
      showApp();
    }).catch(function() { G.role = 'free'; showApp(); });
  } else {
    G.user = null; G.role = 'free';
    showLogin();
  }
});


// =====================================================
// ORST HUB - JavaScript Principal
// =====================================================
var $ = function(id){ return document.getElementById(id); };
var hoje  = new Date();
var hojeStr = hoje.toISOString().slice(0,10);
var DIAS  = ['Domingo','Segunda','Terca','Quarta','Quinta','Sexta','Sabado'];
var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

// Lê um valor em reais com segurança: número, "1234.56", "1.234,56" ou "1234,56". Inválido = 0 (nunca estraga uma soma)
function vNum(v){ if(typeof v==='number') return isFinite(v)?v:0; if(v==null) return 0; var t=String(v).replace(/[R$\s]/g,''); if(t.indexOf(',')>=0) t=t.replace(/\./g,'').replace(',','.'); var n=parseFloat(t); return isFinite(n)?n:0; }
function fmt(v){ return 'R$ ' + vNum(v).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:0}); }
function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// Dados locais
var lancamentos=[], parceladas=[], metasFin=[], metasVida=[];
var habitos=[], eventos=[], refeicoes=[], sonoLog=[], treinos=[], contas=[];
var dataLoaded=false, semanaOffset=0;

// =====================================================
// TOAST
// =====================================================
function toast(msg, dur){
  dur = dur || 3000;
  var t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function(){ t.classList.remove('show'); }, dur);
}

function openM(id)  { $(id).classList.add('open'); setTimeout(initDateInputs,50); }
function closeM(id) { $(id).classList.remove('open'); }
function closeMBg(e,id){ if(e.target===$(id)) closeM(id); }
function getMonday(off){
  var d=new Date(hoje); var day=d.getDay()||7;
  d.setDate(d.getDate()-day+1+(off*7)); d.setHours(0,0,0,0); return d;
}


// =====================================================
// ALIMENTA\u00C7\u00C3O - Card\u00E1pio semanal com c\u00E1lculo autom\u00E1tico
// =====================================================
var refeicoes = [];

function abrirMobSidebar(tipo){
  var id=tipo==='fin'?'mob-drawer-fin':'mob-drawer-pl';
  var el=document.getElementById(id);
  if(el){ el.classList.add('open'); var ag=document.getElementById('mob-adm-g'); if(ag) ag.style.display=G.role==='admin'?'':'none'; }
}
function fecharMobSidebar(tipo){
  var id=tipo==='fin'?'mob-drawer-fin':'mob-drawer-pl';
  var el=document.getElementById(id); if(el) el.classList.remove('open');
}

// Remove limites de min/max de todos os campos de data
function unlockAllDates(){
  document.querySelectorAll('input[type="date"]').forEach(function(el){
    el.removeAttribute('min');
    el.removeAttribute('max');
    // Define range muito amplo: 1900 a 2099
    el.setAttribute('min','1900-01-01');
    el.setAttribute('max','2099-12-31');
  });
}

// =====================================================
// SISTEMA DE DATAS - mascara dd/mm/aaaa
// =====================================================

// Converte ISO (yyyy-mm-dd) para display (dd/mm/aaaa)
function isoToDisplay(iso) {
  if (!iso) return '';
  var p = iso.split('-');
  if (p.length !== 3) return iso;
  return p[2] + '/' + p[1] + '/' + p[0];
}

// Converte display (dd/mm/aaaa) para ISO (yyyy-mm-dd)
function displayToIso(display) {
  if (!display) return '';
  // Aceita dd/mm/aaaa ou dd/mm/aa
  var clean = display.replace(/[^0-9]/g, '');
  if (clean.length >= 8) {
    var d = clean.substring(0,2);
    var m = clean.substring(2,4);
    var y = clean.substring(4,8);
    if (parseInt(y) > 1900 && parseInt(y) < 2100 &&
        parseInt(m) >= 1 && parseInt(m) <= 12 &&
        parseInt(d) >= 1 && parseInt(d) <= 31) {
      return y + '-' + m + '-' + d;
    }
  }
  return '';
}

// Aplica mascara automatica enquanto digita
function applyDateMask(el) {
  var v = el.value.replace(/\D/g,'');
  if (v.length >= 2) v = v.substring(0,2) + '/' + v.substring(2);
  if (v.length >= 5) v = v.substring(0,5) + '/' + v.substring(5);
  if (v.length > 10) v = v.substring(0,10);
  el.value = v;
  // Valida
  var iso = displayToIso(v);
  if (v.length === 10) {
    el.classList.toggle('valid', !!iso);
    el.classList.toggle('invalid', !iso);
  } else {
    el.classList.remove('valid','invalid');
  }
}

// Inicializa todos os campos de data com mascara
function initDateInputs() {
  document.querySelectorAll('.date-input').forEach(function(el) {
    if (el._dateInited) return;
    el._dateInited = true;
    el.addEventListener('input', function() { applyDateMask(this); });
    el.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') e.preventDefault();
    });
    el.placeholder = 'dd/mm/aaaa';
    el.maxLength = 10;
  });
}

// Pega valor ISO de um campo de data
function getDateVal(id) {
  var el = $(id); if (!el) return '';
  var v = el.value || '';
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  return displayToIso(v) || v;
}

// Define valor em campo de data (suporta type=date e type=text)
function setDateVal(id, val) {
  var el = $(id); if (!el) return;
  if (!val) { el.value = ''; return; }
  if (el.type === 'date') {
    el.value = /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : (displayToIso(val) || '');
  } else {
    el.value = /^\d{4}-\d{2}-\d{2}$/.test(val) ? isoToDisplay(val) : val;
  }
}

// Verifica se habito deve ser feito hoje baseado na frequencia
function habitoDeveHoje(h){
  var freq = h.freq || 'Diario';
  var diaSem = hoje.getDay(); // 0=dom, 1=seg...
  var DIAS_FULL = ['Domingo','Segunda','Terca','Quarta','Quinta','Sexta','Sabado'];
  var diaAtual = DIAS_FULL[diaSem];
  if(freq === 'Diario') return true;
  if(freq === 'Seg-Sex') return diaSem >= 1 && diaSem <= 5;
  if(freq === 'Fins de semana') return diaSem === 0 || diaSem === 6;
  if(freq === '3x por semana') return [1,3,5].indexOf(diaSem) >= 0;
  if(freq === 'Personalizado'){
    if(!h.dias || !h.dias.length) return true;
    return h.dias.indexOf(diaAtual) >= 0;
  }
  return true;
}

// =====================================================
// SISTEMA DE GAMIFICA\u00C7\u00C3O - Meta semanal de treinos
// =====================================================

// Configura\u00E7\u00E3o salva localmente e no Firebase
var G_META = {
  qtd: 5,           // Meta de treinos por semana
  premio: 'Autocuidado',
  streakSemanas: 0, // Semanas consecutivas batendo a meta
  streakDias: 0,    // Dias consecutivos treinando
  xpTotal: 0,       // XP acumulado total
  nivel: 'Iniciante',
  trofeus: [],      // Lista de trof\u00E9us conquistados
  reagendamentos: 3,// Vidas dispon\u00EDveis esta semana
  ultimaVerificacao: ''
};

var NIVEIS = [
  {min:0,   nome:'Iniciante',   icon:'\uD83C\uDF31'},
  {min:50,  nome:'Guerreiro',   icon:'\u2694\uFE0F'},
  {min:150, nome:'Consistente', icon:'\uD83D\uDCAA'},
  {min:350, nome:'Elite',       icon:'\uD83D\uDD25'},
  {min:700, nome:'Lend\u00E1rio',    icon:'\uD83D\uDC51'},
];

function getNivel(xp){
  var n = NIVEIS[0];
  for(var i=0;i<NIVEIS.length;i++){
    if(xp >= NIVEIS[i].min) n = NIVEIS[i];
  }
  return n;
}

// =====================================================
// ENTRAR E SAIR
// =====================================================
var PAGINA = document.getElementById('login-screen') ? 'hub' : (document.getElementById('sis-planner') ? 'planner' : 'financas');
var _saindo = false;
function doLogout() { _saindo = true; auth.signOut(); }
function showLogin(){
  if(PAGINA!=='hub'){ location.replace('index.html'+(_saindo?'':'#entrar-'+PAGINA)); return; }
  _saindo = false;
  $('login-screen').classList.remove('hidden');
  $('app').classList.remove('visible');
}
function showApp(){
  var volta = PAGINA==='hub' && /^#entrar-(financas|planner)$/.exec(location.hash);
  if(volta){ location.replace(volta[1]+'.html'); return; }
  if(PAGINA==='hub') $('login-screen').classList.add('hidden');
  $('app').classList.add('visible');
  renderUserUI();
  aoEntrar();
}

// =====================================================
// DADOS DO USUARIO NA TELA
// =====================================================
function _txt(id,t){ var e=$(id); if(e) e.textContent=t; }
function _foto(id,url){ var e=$(id); if(e) e.innerHTML='<img src="' + url + '" alt="av">'; }
function renderUserUI(){
  var ini = (G.name || G.user.email || 'O').charAt(0).toUpperCase();
  var rl  = G.role==='admin'?'Admin':G.role==='premium'?'Premium':'Free';
  var rc  = 'role-' + G.role;
  var isPrem = G.role==='premium' || G.role==='admin';
  _txt('tb-un', G.name || ''); _txt('tb-role', rl); $('tb-role').className = 'tb-role ' + rc;
  _txt('sb-un', G.name || ''); _txt('sb-em', G.user.email || ''); _txt('sb-bdg', rl);
  if($('sb-bdg')) $('sb-bdg').className = 'sb-badge ' + rc;
  _txt('sb-un2', G.name || ''); _txt('sb-em2', G.user.email || '');
  ['tb-av','sb-av','sb-av2'].forEach(function(id,i){ if(G.avatarUrl) _foto(id,G.avatarUrl); else _txt(['tb-av-l','sb-av-l','sb-av-l2'][i],ini); });
  ['sb-fmet','sb-finv','sb-fan','sb-fp'].forEach(function(id){ var el=$(id); if(el) el.classList.toggle('locked', !isPrem); });
  ['sb-adm-g','card-usab','nav-usab'].forEach(function(id){ var el=$(id); if(el) el.style.display = G.role==='admin' ? '' : 'none'; });
  if($('nav-planner')) $('nav-planner').classList.toggle('locked', !isPrem);
  if($('card-planner')) $('card-planner').style.opacity = isPrem ? '1' : '0.6';
  if($('free-banner')) $('free-banner').style.display = isPrem ? 'none' : '';
  _txt('hub-day', hoje.getDate());
  _txt('hub-date', DIAS[hoje.getDay()] + ' - ' + MESES[hoje.getMonth()] + ' ' + hoje.getFullYear());
}

// =====================================================
// TROCAR DE SISTEMA
// =====================================================
var SIS_URL = { hub:'index.html', perfil:'index.html#perfil', financas:'financas.html', planner:'planner.html', ia:'financas.html#ia' };
function irPara(url){
  // No endereço antigo (github.io) só existe o Hub: Finanças e Planner abrem no site oficial
  if(/github\.io$/.test(location.hostname) && /^(financas|planner)\.html/.test(url)) url='https://orst-hub.web.app/'+url;
  location.href = url;
}
function goSis(s){
  if(!$('sis-' + s)){ irPara(SIS_URL[s] || 'index.html'); return; }
  document.querySelectorAll('.sistema').forEach(function(x){ x.classList.toggle('active', x.id==='sis-'+s); });
  function topoDaTela(){ $('sis-' + s).querySelectorAll('.pg-area').forEach(function(pg){ pg.scrollTop=0; }); }
  topoDaTela(); setTimeout(topoDaTela, 10);
  ['hub','financas','planner','perfil'].forEach(function(ss){ var b=$('mn-'+ss); if(b) b.classList.toggle('active', ss===s); });
  if(window.orstTelemetria){ orstTelemetria.app(PAGINA); if(s==='ia') orstTelemetria.evento('Assistente IA','financas'); }
  aoAbrirSis(s);
}
function mobNav(sis){ goSis(sis); }
// Parte depois do # (ex.: financas.html#f-planos), usada uma vez só
function pegarAncora(){ var h=location.hash.slice(1); if(h) history.replaceState(null,'',location.pathname+location.search); return h; }

// App instalável
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('sw.js').catch(function(err) { console.log('SW erro:', err); });
  });
}
