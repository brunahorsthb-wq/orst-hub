/*
 * ORST — catálogo AUTOMÁTICO de funcionalidades (painel Usabilidade).
 *
 * Usado pelo app de Implantação/TI (para registrar o uso) e pela página
 * Usabilidade (para montar a lista do que existe). Os dois leem o MESMO código
 * do app, então toda função nova que tiver um botão (onclick/onchange) entra
 * sozinha na medição e na lista de "não usadas" — sem precisar cadastrar nada.
 *
 * Só nomes de funções do código são enviados (nunca textos, nomes de lojas
 * ou de pessoas). NOMES traduz para português; funções novas sem tradução
 * recebem um nome automático a partir do nome no código.
 */
(function (w) {
  // Funções de tela (filtros, buscas, desenho) que não são "uso de funcionalidade"
  var IGNORAR = ('if return this event confirm alert window document setTimeout clearTimeout Number String parseInt ' +
    'encodeURIComponent scrollTo $ v att esc nrm uid fecha render function irAba salvar evData mudaDia verFase ' +
    'mlBusca mlConta mlTodas pcBusca pcConta pcTodas mdAdd setFD setFL setFTL setFIMP setModo ' +
    'renderAgenda renderDiario renderImpl renderLinks renderLojas renderMatriz renderPend renderProcs renderTrein renderVis').split(' ');

  // Nomes das abas (data-p) — iguais aos que já eram medidos
  var ABAS = { painel: 'Painel', impl: 'Implantações', lojas: 'Lojas', pend: 'TI e pendências', trein: 'Treinamentos',
    ind: 'Indicadores', melh: 'TI e pendências', agenda: 'Agenda', links: 'Links', diario: 'Checklist diário' };

  var NOMES = {
    // nomes antigos mantidos (histórico continua somando)
    formImpl: 'Cadastro de implantação', formMissao: 'Missões', togEtapa: 'Etapa concluída', formPend: 'Pendência registrada',
    formChamado: 'Chamado TI', formTrein: 'Treinamento registrado', formAtividade: 'Registro de atividade', abrirLoja: 'Histórico da loja',
    copiarRelLoja: 'Relatório da loja', setAval: 'Avaliação pós-implantação', concluir: 'Conclusão de implantação',
    copiarResumo: 'Resumo WhatsApp', exportar: 'Backup',
    // implantações
    apagarImpl: 'Apagar implantação', reabrir: 'Reabrir implantação', pausar: 'Pausar implantação', moverImpl: 'Mudar ordem dos cartões',
    setArqImpl: 'Arquivar implantação', concluirRapida: 'Concluir pelo cartão', relatorioFinal: 'Relatório final', fecharRel: 'Fechar relatório',
    formEncerrar: 'Encerrar implantação', formAceite: 'Aceite da implantação', visaoGerente: 'Visão do gerente', formLicoes: 'Lições aprendidas',
    addEtapa: 'Adicionar etapa', rmEtapa: 'Remover etapa', moveEtapa: 'Mover etapa', concluirEtapa: 'Concluir etapa', voltarEtapa: 'Voltar etapa',
    togMissao: 'Missão concluída', rmMissao: 'Remover missão', addTarefa: 'Adicionar tarefa', comentar: 'Comentário',
    formDecisao: 'Decisão registrada', formRisco: 'Risco registrado', rmRisco: 'Remover risco', formOndas: 'Ondas e cronograma',
    abrirPront: 'Prontidão da loja', editarPront: 'Editar prontidão', togPront: 'Marcar prontidão',
    formMetAdo: 'Meta de adoção', formRegAdo: 'Registro de adoção', rmRegAdo: 'Remover registro de adoção', formIndicador: 'Indicador da implantação', rmInd: 'Remover indicador',
    formTeste: 'Teste da implantação', setTeste: 'Resultado de teste', rmTeste: 'Remover teste',
    setAvalObs: 'Observação da avaliação', evFeito: 'Data marcada como feita', limparVencidas: 'Limpar datas vencidas',
    // modelos
    abrirTpls: 'Modelos de implantação', formTpl: 'Editar modelo', apagarTpl: 'Apagar modelo', ocultarTpl: 'Ocultar modelo',
    formModelos: 'Gerenciar modelos', salvarComoModelo: 'Salvar como modelo', salvarMeuModelo: 'Salvar meu modelo', apagarMeuModelo: 'Apagar meu modelo',
    // lojas, pessoas e treinamento
    formLoja: 'Cadastro de loja', apagarLoja: 'Apagar loja', formLojaImpl: 'Lojas da implantação', formLojasEmImpl: 'Lojas em várias implantações',
    formVariasLojas: 'Mudar várias lojas', rmLojaImpl: 'Tirar loja da implantação', formColarLoja: 'Colar lista de lojas', formSuspeitas: 'Corrigir lojas suspeitas',
    formPart: 'Pessoas e setores', rmPart: 'Remover pessoa da implantação', formPessoa: 'Cadastro de pessoa', formFunc: 'Cadastro de funcionário',
    rmFunc: 'Remover funcionário', formFuncoes: 'Treinamento por função', togTreinPart: 'Pessoa treinada', treinarTodos: 'Marcar todos treinados',
    setTreinLoja: 'Loja treinada', setTreinLojaData: 'Data do treinamento da loja', renderMatriz: 'Matriz de treinamento',
    // pendências, TI e chamados
    apagarPend: 'Apagar pendência', resolverPend: 'Resolver pendência', reabrirPend: 'Reabrir pendência', formColarTI: 'Colar pendências do TI',
    apagarCham: 'Apagar chamado', avancaCham: 'Avançar chamado', copiarCham: 'Copiar chamado',
    formDem: 'Ideia ou demanda', verDem: 'Ver demanda', mudaStDem: 'Mudar status da demanda', setStatusDem: 'Status da demanda',
    arquivarDem: 'Arquivar demanda', desarquivar: 'Desarquivar', novaDemImpl: 'Demanda da implantação', vincularDem: 'Vincular demanda',
    formSistemas: 'Lista de sistemas', formTrello: 'Importar do Trello', arquivarTrello: 'Arquivar cartão do Trello',
    // fotos e arquivos
    formPendMis: 'Colar pendências na missão', moverMis: 'Mudar ordem das missões', moverPessoa: 'Mudar ordem das pessoas', moveEtapa: 'Mudar ordem das etapas', moverPendMis: 'Mudar ordem das pendências da missão', moverLojaImpl: 'Mudar ordem das lojas na implantação', eeSobe: 'Subir etapa (editar missão)', eeTira: 'Tirar etapa (editar missão)', comentarMis: 'Comentário na missão', formComent: 'Editar comentário', formRetPend: 'Retorno do TI na pendência', rmRetPend: 'Apagar retorno do TI',
    formMidia: 'Fotos e arquivos', verMidia: 'Ver foto ou arquivo', rmMidia: 'Remover foto ou arquivo',
    // rotina, agenda, notas e links
    togChk: 'Item do checklist', copiarDiario: 'Copiar checklist diário', formRotina: 'Rotina', togRot: 'Item da rotina',
    formAgenda: 'Agenda', formEvento: 'Evento na agenda', rmAgenda: 'Remover da agenda', agendas: 'Google Agenda', togGcalTema: 'Tema do Google Agenda',
    addNota: 'Anotação rápida', editNota: 'Editar anotação', rmNota: 'Remover anotação', encNota: 'Encaminhar anotação', voltaNota: 'Voltar anotação', abrirRefNota: 'Abrir origem da anotação',
    formLink: 'Link', formColarLinks: 'Colar links', formMsg: 'Mensagem pronta', togMsg: 'Mensagem enviada', copiar: 'Copiar texto',
    // processos e relatórios
    formProc: 'Processo da biblioteca', verProc: 'Ver processo', apagarProc: 'Apagar processo',
    formRelSemana: 'Relatório da semana', gerarRelSem: 'Gerar relatório da semana',
    // Claude, dados e ambiente
    formClaude: 'Colar do Claude', formColarChk: 'Colar checklist', formColarLista: 'Colar lista',
    formDados: 'Dados e backup', backupAgora: 'Backup agora', restaurarBackup: 'Restaurar backup', importar: 'Importar dados', corrigirDados: 'Corrigir dados',
    abrir: 'Abrir implantação', apagar: 'Apagar item', setAmb: 'Trocar de ambiente', trocarTema: 'Trocar tema'
  };

  var PREF = [['form', ''], ['rm', 'Remover '], ['apagar', 'Apagar '], ['set', 'Definir '], ['tog', 'Marcar '], ['copiar', 'Copiar '],
    ['ver', 'Ver '], ['abrir', 'Abrir '], ['mover', 'Mover '], ['add', 'Adicionar '], ['novo', 'Novo '], ['nova', 'Nova '], ['gerar', 'Gerar ']];

  function humano(fn) {
    var resto = fn, pre = '';
    for (var i = 0; i < PREF.length; i++) {
      var p = PREF[i][0];
      if (fn.indexOf(p) === 0 && fn.length > p.length && /[A-Z]/.test(fn.charAt(p.length))) { pre = PREF[i][1]; resto = fn.slice(p.length); break; }
    }
    var t = resto.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    t = (pre + t).replace(/\s+/g, ' ').trim();
    return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 60);
  }
  function nome(fn) { return NOMES[fn] || humano(fn); }

  // Primeira função "de verdade" chamada num onclick/onchange
  var RX_CALL = /(?:^|[^\w.$])([A-Za-z_$][\w$]*)\s*\(/g;
  function funcaoDe(codigo) {
    RX_CALL.lastIndex = 0; var m;
    while ((m = RX_CALL.exec(codigo || ''))) { if (IGNORAR.indexOf(m[1]) < 0) return m[1]; }
    return null;
  }

  // Catálogo a partir do código-fonte do app (o mesmo texto que o navegador recebe)
  function catalogo(src) {
    var vistos = {}, lista = [];
    function add(n) { if (n && !vistos[n]) { vistos[n] = 1; lista.push(n); } }
    var rxAba = /class="tab[^"]*"[^>]*data-p="([a-z]+)"|data-p="([a-z]+)"[^>]*class="tab[^"]*"/g, m;
    while ((m = rxAba.exec(src))) add(ABAS[m[1] || m[2]] || humano(m[1] || m[2]));
    var rxAttr = /on(?:click|change)=\\?"((?:[^"\\]|\\.)*?)\\?"/g;
    while ((m = rxAttr.exec(src))) { var f = funcaoDe(m[1].replace(/\\'/g, "'")); if (f) add(nome(f)); }
    return lista;
  }

  // Páginas de menu (ex.: Planner no Hub): data-page="pl-..." com o nome no último <span>
  function paginas(src, prefixo) {
    var rx = new RegExp('data-page="' + prefixo + '[\\w-]*"[^>]*>\\s*<span class="sb-ic">[^<]*</span>\\s*<span>([^<]+)</span>', 'g'), m, vistos = {}, lista = [];
    while ((m = rx.exec(src))) { var t = m[1].trim(); if (!vistos[t]) { vistos[t] = 1; lista.push(t); } }
    return lista;
  }

  w.ORST_FUNCOES = { ABAS: ABAS, NOMES: NOMES, nome: nome, funcaoDe: funcaoDe, catalogo: catalogo, paginas: paginas };
})(window);
