# ORST Telemetria — padrão de integração

O painel **Usabilidade** do ORST Hub (`usabilidade.html`) mostra o uso real de todos os aplicativos ORST.
Cada app envia eventos anônimos para a coleção `telemetria` do Firestore do projeto **orst-hub**,
usando o arquivo `orst-telemetria.js`.

## Como funciona

```
 App (Finanças, Implantação, CAFÉ, Dona, novos)
   └─ orst-telemetria.js ──REST──▶ Firestore orst-hub / telemetria   (somente criação)
                                              │
 ORST Hub ▸ usabilidade.html ◀────leitura─────┘   (somente role 'admin')
```

- Independente do login e do Firebase de cada app: não muda nada no funcionamento deles.
- Nunca lança erro: se a rede ou as regras falharem, o evento é descartado em silêncio.
- **Privacidade:** o "usuário" é um código aleatório por navegador/aparelho (`vid`). Não envia nome,
  e-mail, uid, conteúdo digitado nem caminhos de URL (só os nomes de funcionalidades mapeados).
- Cada pessoa pode desligar a coleta no próprio aparelho: `orstTelemetria.desligar(true)`
  (no Hub há uma opção para isso na página Usabilidade).

## Eventos

| `ev`             | Quando                                                        | Campos extras |
| ---------------- | ------------------------------------------------------------- | ------------- |
| `abertura`       | Novo acesso (abriu o app ou voltou após 30 min sem atividade) | —             |
| `retorno`        | Primeiro acesso do dia de quem já usou o app em outro dia     | —             |
| `login`          | Login bem-sucedido                                            | —             |
| `funcionalidade` | Uso de uma funcionalidade                                     | `f` (nome)    |
| `tempo`          | Tempo de uso com a tela visível e interação recente           | `seg`         |
| `abrir_app`      | Só no Hub: clique em um card de aplicativo                    | `f` (app)     |

Campos de todos os eventos: `app`, `ev`, `vid`, `sid` (sessão), `dia` (AAAA-MM-DD), `ts`, `v` (versão), `plat` (mobile/desktop), `pwa` (app instalado).

## Integrar um aplicativo novo

1. **Registre o app** em `orst-apps.js` (no Hub): `id`, nome, ícone, link e o catálogo de funcionalidades.
2. **Copie** `orst-telemetria.js` para a pasta pública do app (ex.: `public/orst-telemetria.js` num app Vite).
3. **Inclua no `index.html`** do app, com o mesmo `id`:

   ```html
   <script>
     window.ORST_TELEMETRIA = {
       app: 'meuapp',
       rotas: {                       // opcional, para apps com rotas (React Router etc.)
         login: ['/login'],           // de uma dessas rotas para a área logada = evento login
         area:  ['/app'],             // prefixos da área logada
         mapa:  [['/app/vendas', 'Vendas'], ['/app', 'Início']]  // rota → funcionalidade
       }
     };
   </script>
   <script src="/orst-telemetria.js" defer></script>
   ```

   Rotas fora do `mapa` não são registradas, então URLs com dados pessoais (slugs, ids) nunca saem do app.

4. **Funcionalidades que não são rotas** (botões, ações): `window.orstTelemetria?.evento('Nome da funcionalidade')`.
   Use os mesmos nomes do catálogo em `orst-apps.js`.
5. Publique. O app passa de "Aguardando integração" para "Integrado" no painel com o primeiro evento.

## Configuração única no Firebase (orst-hub)

Cole o bloco de `firestore-telemetria.rules` nas regras do Firestore do projeto orst-hub
(Console do Firebase → Firestore Database → Regras), **sem apagar as regras existentes**, e publique.
Sem isso, os apps não conseguem gravar e o painel mostra o aviso de configuração.

## Status atual

| App              | `id`          | Onde está instrumentado                                                  |
| ---------------- | ------------- | ------------------------------------------------------------------------ |
| ORST Hub         | `hub`         | `index.html` (cliques nos cards)                                         |
| ORST Finanças    | `financas`    | `financas.html` (páginas, assistente IA) e `index.html` (login)         |
| Gestão de Implantação e TI | `implantacao` | `implantacao.html` — **automático**: toda aba e todo botão (`onclick`/`onchange`) é medido pelo nome da função, e a Usabilidade lê o catálogo do próprio arquivo (`orst-funcoes.js`) |
| Planner e Rotina | `planner` | `planner.html` (páginas do menu; catálogo lido automaticamente dos itens `pl-`) |
| ORST CAFÉ        | `cafe`        | repositório orst-cafe: `index.html` + `src/services/analytics.ts`        |
| ORST Dona        | `dona`        | repositório orst-dona: `index.html`                                      |

## Automático (desde a v63 do Hub)

- **Funções novas no app de Implantação/TI:** não precisa cadastrar. Qualquer botão novo com `onclick="minhaFuncao(...)"`
  é medido e aparece na Usabilidade (inclusive em "Não usadas"). Para um nome bonito em português, acrescente a
  função em `NOMES` no `orst-funcoes.js`; sem isso, o nome é gerado a partir do código.
- **Apps novos:** um app que já envia eventos aparece sozinho na Usabilidade como "Novo app". Cadastre em
  `orst-apps.js` para dar nome, ícone e catálogo.
