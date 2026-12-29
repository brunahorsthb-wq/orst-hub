/*
 * Registro dos aplicativos do ecossistema ORST.
 * Um app novo que já envia telemetria aparece SOZINHO na Usabilidade (como "novo").
 * Para dar nome, ícone e catálogo a ele, adicione uma entrada aqui e instale o orst-telemetria.js no app com o mesmo `id` (veja TELEMETRIA.md).
 *
 * funcionalidades: catálogo do que o app oferece. Serve para o painel mostrar
 * também o que NÃO está sendo usado. Os nomes precisam ser iguais aos enviados
 * pelo app (orstTelemetria.evento('Nome') ou mapa de rotas).
 */
window.ORST_APPS = [
  {
    id: 'financas', nome: 'ORST Finanças', icone: 'icon-192.png', url: 'financas.html',
    funcionalidades: ['Dashboard', 'Lançamentos', 'Por forma de pagamento', 'Contas', 'Parceladas', 'Metas', 'A pagar',
      'A receber', 'Investimentos', 'Visão anual', 'Patrimônio', 'Planos', 'Categorias', 'Painel admin']
  },
  {
    // Funcionalidades AUTOMÁTICAS: a Usabilidade lê o próprio implantacao.html (orst-funcoes.js),
    // então toda aba ou botão novo entra sozinho. A lista abaixo é só o mínimo garantido.
    id: 'implantacao', nome: 'Gestão de Implantação e TI', icone: 'icon-192.png', url: 'implantacao.html', fonte: 'implantacao.html',
    funcionalidades: ['Painel', 'Implantações', 'Lojas', 'TI e pendências', 'Treinamentos', 'Indicadores']
  },
  {
    id: 'planner', nome: 'Planner e Rotina', icone: 'icon-192.png', url: 'planner.html', fonte: 'planner.html', paginas: 'pl-',
    funcionalidades: ['Dashboard', 'Agenda', 'Hábitos', 'Metas', 'Alimentação', 'Sono', 'Treino', 'Evolução']
  },
  {
    id: 'cafe', nome: 'ORST CAFÉ', icone: 'app-cafe.png', url: 'https://orst-cafe.web.app',
    funcionalidades: ['Início (dashboard)', 'Consultor IA', 'Assistente IA', 'Financeiro', 'Gasto registrado', 'Fluxo de caixa', 'Contas',
      'Produção', 'Estoque', 'Vendas', 'Clima', 'Mercado / cotações', 'Calendário', 'Histórico', 'Relatórios', 'Relatório',
      'Relatório de safra', 'Fotos', 'Troca de dias', 'Pulverização', 'Treinamento', 'Diário', 'Diário criado', 'Talhões',
      'Planos', 'Perfil', 'Onboarding', 'Cadastro']
  },
  {
    id: 'dona', nome: 'ORST Dona', icone: 'app-dona.png', url: 'https://orst-dona.web.app',
    funcionalidades: ['Painel', 'Agenda', 'Serviços', 'Clientes', 'Financeiro', 'Relatórios', 'Perfil', 'Ajuda',
      'Cliente: início', 'Cliente: explorar', 'Cliente: agendar', 'Cliente: agendamentos', 'Cliente: perfil',
      'Admin', 'Onboarding', 'Cadastro']
  }
];
// No site unificado, CAFÉ e Dona ficam no mesmo endereço do Hub (/cafe/ e /dona/).
if (!/github\.io$/.test(location.hostname)) {
  window.ORST_APPS.forEach(function (a) { if (a.id === 'cafe') a.url = 'cafe/'; if (a.id === 'dona') a.url = 'dona/'; });
}
/* O próprio Hub registra os cliques nos cards com app = 'hub'. */
window.ORST_PORTAL = { id: 'hub', nome: 'ORST Hub (portal)' };
