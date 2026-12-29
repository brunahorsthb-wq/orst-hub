# CONTEXTO — ORST Hub (`orst-hub`)

> **Regra obrigatória:** atualize este arquivo a cada mudança estrutural. Nenhuma mudança está "pronta" enquanto
> este arquivo não refletir o estado atual. Toda decisão entra em **8. Decisões importantes**.
>
> ⚠️ **Este repositório é PÚBLICO.** Aqui só entram regras e estrutura. Nada de dados do trabalho (endereços
> internos, números de orçamento, nomes de pessoas, quadros do Trello). O que for interno vai para o `orst-docs`
> (privado).
>
> Última conferência deste arquivo: 19/12/2026.

---

## 1. Sobre o sistema

- **O que é:** a porta de entrada da ORST. Um site/app (PWA) que reúne:
  - **Hub** (tela inicial, `index.html`), com acesso a todos os sistemas;
  - **Finanças** (`financas.html`, repositório `orst-financas`): lançamentos, Lançar o mês, contas, parceladas, a pagar/receber,
    metas, orçamento, investimentos, patrimônio, Visão anual;
  - **Planner e Rotina** (`planner.html`, repositório `orst-planner`): agenda, hábitos, metas de vida, treino, sono, alimentação;
  - **Gestão de Implantação e TI** (`implantacao.html`), com dois ambientes: 🏢 **Centrão** e 🚀 **ORST**;
  - **Usabilidade** (`usabilidade.html`): painel de uso dos apps (telemetria);
  - **Vendas** (`vendas.html`): página do plano Premium;
  - atalhos para o **ORST CAFÉ** (`/cafe`) e o **ORST Dona** (`/dona`), que têm repositórios próprios.
- **Dona do produto:** Bruna.
- **Perfis de acesso:** `free`, `premium`, `admin` (campo `role` em `users/{uid}`; só admin muda o `role`).

## 2. Stack técnica

| Camada | Tecnologia |
|---|---|
| Telas | HTML + JavaScript puro (ES5, sem build), CSS no próprio arquivo |
| App instalável | PWA: `manifest.json` + `sw.js` (cache com versão `orst-hub-vNN`) |
| Login e dados | Firebase (projeto **orst-hub**): Authentication (e-mail e senha) + Firestore (SDK compat 10.x) |
| Gráficos | Chart.js 4.4.1 (cdnjs) |
| Publicação | GitHub Actions → Firebase Hosting (`site-unificado.yml`) |
| Testes | Playwright (scripts locais da sessão; não versionados) |

## 3. Identificadores

| Item | Valor |
|---|---|
| Site oficial | `orst-hub.web.app` (também GitHub Pages do repositório) |
| Endereço de teste | canal `teste` do Firebase Hosting (`orst-hub--teste-….web.app`), publicado pelo ramo `teste` |
| Teste no PC | `ABRIR TESTE.bat` → `http://localhost:5500` |
| Ramos | `main` = oficial · `teste` = ambiente de teste · `claude/…` = trabalho das sessões |
| Versão do app | `sw.js` → `orst-hub-v87` (sobe 1 a cada publicação) |

## 4. Estrutura do repositório

```
index.html          Hub: login, tela inicial e perfil
orst-base.js/.css   Base comum do Hub, Finanças e Planner (login, DB, janelas, datas, visual)
orst-firebase.js    SDK do Firebase
implantacao.html    Gestão de Implantação e TI (Centrão e ORST)
usabilidade.html    Painel de uso dos apps
vendas.html         Página do plano Premium
orst-telemetria.js  Envia eventos de uso (desligado no ambiente de teste)
orst-funcoes.js     Catálogo automático de funcionalidades (lido pela Usabilidade)
orst-apps.js        Lista dos apps medidos na Usabilidade
orst-teste.js       Modo teste: faixa vermelha, não grava na nuvem, ícone TESTE
orst-backup.js      Backup de tudo (download) + cópias automáticas na nuvem + restaurar
orst-avisos.js      Janelas de aviso/confirmação (confirmar, aviso)
orst-guia.js        Primeiro acesso guiado
orst-instalar.js    Convite para instalar o app
sw.js               Service worker (cache e versão)
manifest*.json      PWA oficial e de teste
teste-local/        Servidor de teste no PC (PowerShell)
testes/regras/      Testes das regras do Firestore
firestore*.rules    Regras de segurança do Firestore
.github/workflows/  Publicação (oficial e teste)
*.md                Documentação (não dispara publicação)
```

## 5. Padrões aplicados aqui

| Regra | Como foi aplicada |
|---|---|
| Toda mudança vale para os dois ambientes | Implantação: testar sempre Centrão **e** ORST |
| Teste antes do oficial | Ramo `teste` → endereço de teste; oficial só depois do "pode publicar" (Bruna pode liberar direto) |
| Banco: só acrescentar | Nunca renomear nem apagar coleção ou campo; recursos novos usam coleções novas |
| Dados do trabalho fora do código | Antes de cada commit, rode a verificação de termos proibidos (a lista fica no `orst-docs`, privado) e confirme que dá 0 |
| Segredos | Só nos campos de segredo do GitHub; nunca no chat nem no código |
| Celular primeiro | Toda tela testada em 390 px, sem rolagem lateral |

## 6. Coleções no Firestore (projeto orst-hub)

Tudo fica em `users/{uid}/…` (só o próprio usuário ou admin acessa). **Só acrescentar — nunca renomear nem apagar.**

| App | Coleções |
|---|---|
| Finanças | `lancamentos`, `contas`, `categorias`, `bancos-custom`, `parceladas`, `apagar`, `receber`, `investimentos`, `ativos`, `passivos`, `metas-fin`, `fixos`, `orcamento` |
| Planner | `eventos`, `habitos`, `treinos`, `sono`, `refeicoes`, `metas-vida` |
| Implantação | `implantacao` (estado em partes + `meta4`), `impl_backup` (cópias diárias), `impl_midia` (fotos) |
| Hub | `hub_backup` (cópias semanais de Finanças e Planner) |
| Perfil | documento `users/{uid}` (`role`, `name`, `finReservas2`, `finSemTransf`…) |
| Telemetria | `telemetria/{id}` (só criar; só admin lê) |

Marcas usadas nos lançamentos: `origem` = `fixo:<id>:<AAAA-MM>`, `parc:<id>:<n>` ou `apagar:<id>` (evita lançar duas vezes).

## 7. Regras de negócio (com o porquê)

- **Transferências entre contas e caixinhas não são gasto nem renda.** Elas somavam duas vezes nos totais
  (12/2026). Ficam fora do Dashboard, da Visão anual e do orçamento.
- **"Lançar o mês" só cria lançamentos quando a Bruna confirma**, e marca a origem para não duplicar. O que parece
  já lançado à mão vem desmarcado.
- **Ambiente de teste não grava na nuvem** (lê os dados oficiais; gravações viram nada) e não mede uso.
- **Cópias na nuvem:** Finanças e Planner, 1 por semana (guarda 52 semanas + 1 por mês por 5 anos). Implantação,
  1 por dia (30 dias + 1 por mês por 24 meses). Restaurar sempre guarda antes uma cópia de como está.
- **Lembrete mensal** (sexta) para baixar um backup e guardar no Google Drive; não aparece no teste.

## 8. Decisões importantes

| Data | Decisão |
|---|---|
| 12/2026 | Ambientes da Implantação renomeados para 🏢 Centrão e 🚀 ORST (v62) |
| 12/2026 | Usabilidade automática: toda função nova com botão entra sozinha na medição (v63) |
| 12/2026 | Comentários, Retorno do TI, ordem de missões/lojas/pessoas/etapas por arrastar (v64–v74) |
| 12/2026 | Ambiente de teste online (ramo `teste`) e no PC; ícone e janela vermelhos (v75–v76) |
| 12/2026 | Botão "Backup de tudo" e lembrete (v77); cópias automáticas na nuvem e restaurar (v81) |
| 12/2026 | Visão anual completa: categorias com %, conferência por clique, caixinhas, relatório (v78–v80) |
| 12/2026 | Lançar o mês, fixos, busca (v82); orçamento, metas com caixinha, saldo automático (v83) |
| 28/12/2026 | Finanças e Planner separados em `orst-financas` e `orst-planner`, com base comum no Hub (v87, já com as correções de totais da v86). Consertos: totais de Parceladas; no Planner, trocar semana, metas de vida e os dados da Missão da semana |
| 28/12/2026 | Implantação em separação para o `orst-implantacao`; a variável `IMPLANTACAO_SEPARADA` liga a troca. Até a virada há duas cópias do `implantacao.html`: mudou uma, atualize a outra. Plano no `orst-docs` |
| 12/2026 | Adotar o padrão "hub + repositórios": `CONTEXTO.md` em cada repo e hub privado `orst-docs` |

## 9. Bugs conhecidos / dívida técnica

- O teste no PC (`ABRIR TESTE.bat`) ainda não foi confirmado funcionando no Windows da Bruna.
- Testes automáticos (Playwright) ficam fora do repositório; vale versionar os principais.

## 10. Pendências e decisões em aberto

- Integração das pendências da Implantação com o TI (em estudo no `orst-docs`).
- Mesmo fluxo de teste para o CAFÉ e o Dona.
- Verificação automática no GitHub que bloqueia dados do trabalho e segredos.
