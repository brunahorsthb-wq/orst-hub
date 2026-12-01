/*
 * Registro dos aplicativos do ecossistema ORST.
 * Para um novo produto aparecer no painel Usabilidade, adicione uma entrada aqui
 * e instale o orst-telemetria.js no app com o mesmo `id` (veja TELEMETRIA.md).
 *
 * funcionalidades: catálogo do que o app oferece. Serve para o painel mostrar
 * também o que NÃO está sendo usado. Os nomes precisam ser iguais aos enviados
 * pelo app (orstTelemetria.evento('Nome') ou mapa de rotas).
 */
window.ORST_APPS = [
  {
    id: 'financas', nome: 'ORST Finanças', icone: 'icon-192.png', url: 'index.html',
    funcionalidades: ['Dashboard', 'Lançamentos', 'Por forma de pagamento', 'Contas', 'Parceladas', 'Metas', 'A pagar',
      'A receber', 'Investimentos', 'Visão anual', 'Patrimônio', 'Planos', 'Categorias', 'Painel admin', 'Assistente IA']
  },
  {
    id: 'implantacao', nome: 'ORST Implantação', icone: 'icon-192.png', url: 'implantacao.html',
    funcionalidades: ['Painel', 'Implantações', 'Lojas', 'Pendências e TI', 'Treinamentos', 'Indicadores',
      'Cadastro de implantação', 'Missões', 'Etapa concluída', 'Pendência registrada', 'Chamado TI', 'Treinamento registrado',
      'Registro de atividade', 'Histórico da loja', 'Relatório da loja', 'Avaliação pós-implantação', 'Conclusão de implantação',
      'Resumo WhatsApp', 'Backup']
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
