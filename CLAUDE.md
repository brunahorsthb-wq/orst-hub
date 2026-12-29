# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Leia primeiro o [`CONTEXTO.md`](CONTEXTO.md).** Regras comuns a todos os apps ORST ficam no repositório privado `orst-docs`.

Regras que nunca podem ser esquecidas:

1. **Fale com a Bruna em português**, com calma e passo a passo ("Passo 1…"), um passo por vez em telas.
2. **Repositório público:** nunca coloque dados do trabalho (endereços internos, orçamentos, nomes, Trello) nem
   segredos. Antes de cada commit, rode a verificação de termos proibidos (a lista fica no `orst-docs`, privado) e confirme que dá 0.
3. **Toda mudança na Implantação vale para Centrão E ORST** — teste os dois.
4. **Não perca dados:** no Firestore só acrescentar; nunca renomear nem apagar coleção ou campo.
5. **Publicar:** suba a versão do `sw.js`, publique no ramo `teste`; o oficial (`main`) só depois do "pode publicar"
   da Bruna (ou quando ela liberar direto). Ao terminar, diga também o que **não** foi testado.

Commits no padrão `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.

## Comandos

Não há build, lint nem `package.json`: os arquivos da raiz são publicados como estão.

| Para | Como |
|---|---|
| Testar no PC | `ABRIR TESTE.bat` (roda `teste-local/servidor.ps1`) → `http://localhost:5500` |
| Publicar no teste | push no ramo `teste` → endereço no resumo da execução em Actions |
| Publicar no oficial | push no `main` (só depois do "pode publicar") |

Mudança só em `*.md`, `testes/`, `firestore*.rules` ou `.gitignore` não dispara publicação.

**Regras do Firestore** (único teste versionado; precisa de Java 11+; usa o simulador, não o banco real):

```bash
cd testes/regras
npm init -y && npm i firebase-tools@13.29.1 @firebase/rules-unit-testing@3.0.4 firebase@10.12.2
echo '{"firestore":{"rules":"../../firestore.rules"},"emulators":{"firestore":{"port":8085}}}' > firebase.json
npx firebase emulators:exec --only firestore --project orst-hub-teste "node teste.mjs"
```

`teste.mjs` é um script único, sem filtro por teste: leia as linhas `PASSOU`/`FALHOU`.
O workflow não publica as regras: `firestore.rules` é a cópia do que está no Console do Firebase, onde são coladas à mão.

## Arquitetura (o que só se percebe lendo vários arquivos)

**Um repositório por sistema; o Hub monta o site.** Aqui ficam o Hub (`index.html`: login, tela inicial, perfil), a
Usabilidade, Vendas e os pacotes comuns. O workflow busca `financas.html`, `planner.html` e `implantacao.html` nos
repositórios `orst-financas`, `orst-planner` e `orst-implantacao` (ramo `teste` ou `main`) e publica tudo no mesmo endereço.

**Base comum do Hub, Finanças e Planner:** `orst-firebase.js` (SDK minificado: não leia) → `orst-teste.js` →
`orst-base.js` → código da página; visual em `orst-base.css`. Mexer na base afeta os três: teste os três. Cada página define
`aoEntrar()` e `aoAbrirSis(nome)`. O login só existe no `index.html`; as outras mandam para `index.html#entrar-<pagina>`.
A Implantação não usa essa base: tem o próprio código e carrega o SDK do gstatic.

**Dois modelos de dados diferentes no mesmo Firestore:**

- **Finanças e Planner:** um documento por item, pelo objeto `DB` do `orst-base.js` (`save`, `getAll`, `update`, `delete`)
  em `users/{uid}/<coleção>`. O `DB` **engole erros**: `save` devolve `null`, `update`/`delete` devolvem `false` e
  `getAll` devolve `[]`. Confira o retorno antes de mostrar sucesso; lista vazia pode ser falha de leitura.
- **Implantação (`implantacao.html`):** um estado único `S`, gravado no `localStorage` e depois na nuvem, dividido em
  documentos `p_<chave>_<n>` com índice em `meta4`. Mude `S` e chame `salvar()`, que grava, redesenha e sincroniza;
  nunca grave as partes direto. Ao abrir, vence a versão com `_upd` maior.

**Ambientes da Implantação:** `S` contém só o ambiente na tela (`AMB`: `trabalho` = Centrão, `pessoal` = ORST); o outro
fica em `OUT`. Para o estado completo (salvar, exportar, copiar) use `juntar()`, nunca `S`; ao trocar `S` inteiro, chame
`particionar()`. Uma lista nova que deva ser separada por ambiente precisa entrar em `PART_KEYS` e ser tratada em `envDe`.

**Navegação:** `goSis` abre o sistema na própria página ou vai para a página dele. `goFP` (Finanças) e `goPP` (Planner)
trocam de tela: tela nova precisa de `id="page-<pid>"`, item de menu com `data-page="<pid>"` (lateral e celular), título no
mapa `T` e a chamada de render. O bloqueio Premium é só de tela, as regras do Firestore não o impõem.

**Modo teste (`orst-teste.js`):** troca os métodos de gravação do SDK compat por funções vazias. Por isso precisa ser
carregado **depois do Firebase e antes do código do app**. Só cobre o SDK: gravação por REST escaparia. Como nada é
gravado, recarregar a página de teste não prova que Finanças/Planner salvou.

**Telemetria:** na Implantação e no menu do Planner, a Usabilidade lê o código-fonte das páginas (`orst-funcoes.js`) para
montar o catálogo; botão com `onclick="funcao(...)"` entra sozinho, mas `addEventListener` não. Nome bonito vai em `NOMES`;
função só de tela, em `IGNORAR`. Página nova de Finanças é manual:
entra no `NOMES` do `financas.html` e, com o mesmo nome, na lista de `orst-apps.js`. Detalhes em `TELEMETRIA.md`.

**CAFÉ e Dona** não estão aqui: o workflow busca os artefatos prontos de `orst-cafe` e `orst-dona` e monta `/cafe` e
`/dona` no site oficial. Ver `SITE-UNIFICADO.md`.

**Implantação em separação:** o destino é o repositório `orst-implantacao`. Até a virada existem duas cópias do
`implantacao.html`; mudou uma, atualize a outra. O teste no PC usa os arquivos de `../orst-implantacao`,
`../orst-financas` e `../orst-planner`: as pastas precisam estar lado a lado.

## Ao acrescentar

- **Coleção nova de Finanças ou Planner:** incluir em `COLS_HUB` no `orst-backup.js`, senão fica fora do backup, e na
  tabela do `CONTEXTO.md`.
- **Arquivo novo na raiz:** incluir em `ASSETS` no `sw.js`. O workflow só copia `orst-*.js`, `*.png`, `manifest*.json` e as
  páginas listadas: página HTML nova ou outro tipo de arquivo precisa entrar no passo "Montar o Hub".
- **Avisos e confirmações:** usar `aviso()` e `await confirmar()` (`orst-avisos.js`), não `alert`/`confirm`.
