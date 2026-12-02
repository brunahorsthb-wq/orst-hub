# Site unificado ORST

Um único endereço com todo o ecossistema:

| Endereço                    | App                                        |
| --------------------------- | ------------------------------------------ |
| `orst-hub.web.app/`         | ORST Hub (Finanças, Implantação, Usabilidade) |
| `orst-hub.web.app/cafe/`    | ORST CAFÉ — mesmo login e dados de sempre  |
| `orst-hub.web.app/dona/`    | ORST Dona — mesmo login e dados de sempre  |

Cada app continua com **seu próprio login e banco de dados** (projetos Firebase orst-cafe e orst-dona).
Só o endereço de publicação muda. Os endereços antigos continuam funcionando normalmente.

## Como funciona

```
orst-cafe (push no main) ─▶ publica orst-cafe.web.app (como sempre)
                         └▶ gera a versão /cafe/  ──┐ (artefato "site-cafe")
orst-dona (push no main) ─▶ publica orst-dona.web.app (como sempre)
                         └▶ gera a versão /dona/  ──┤ (artefato "site-dona")
                                                    ▼
orst-hub ▸ Actions ▸ "Site unificado ORST" (manual) ─▶ orst-hub.web.app
```

- Os apps usam `VITE_BASE` no build: sem ele (padrão) tudo fica igual ao de hoje; com `/cafe/` ou `/dona/` geram a versão para o site unificado.
- Cada app tem seu próprio service worker (app instalável/offline) com escopo `/cafe/` ou `/dona/`; o do Hub ignora essas pastas.
- A página "limpar" do Dona, dentro do site unificado, apaga só os dados do Dona (nunca os do Hub ou do CAFÉ).

## Configuração única (feita pela dona do projeto)

1. **Conta de serviço do orst-hub → GitHub**
   Console do Firebase → projeto **orst-hub** → ⚙️ Configurações do projeto → Contas de serviço →
   **Gerar nova chave privada** (baixa um .json). No GitHub: orst-hub → Settings → Secrets and variables →
   Actions → New repository secret → nome `FIREBASE_SERVICE_ACCOUNT_ORST_HUB`, valor = conteúdo do .json.
   Depois apague o arquivo .json do computador.
2. **Token para buscar as versões do CAFÉ e do Dona**
   GitHub → foto → Settings → Developer settings → Personal access tokens → Fine-grained tokens →
   Generate new token. Repository access: *Only select repositories* → orst-cafe e orst-dona.
   Permissions → Repository permissions → **Actions: Read-only**. Validade: 1 ano.
   Salve como secret `ORST_REPOS_TOKEN` no repositório orst-hub.
3. **Liberar o novo endereço no login dos apps**
   Console do Firebase → projeto **orst-cafe** → Authentication → Configurações → Domínios autorizados →
   Adicionar domínio → `orst-hub.web.app`. Repita no projeto **orst-dona**.
4. **Liberar o novo endereço nas chaves de IA do CAFÉ**
   Google Cloud Console (projeto orst-cafe) → APIs e serviços → Credenciais → abra a chave usada pela IA
   (Gemini) e a de voz (TTS) → Restrições de aplicativo → Referenciadores HTTP → adicionar
   `https://orst-hub.web.app/*`. Sem isso, a IA do CAFÉ não responde no endereço novo.
5. **Hosting do orst-hub ativo**
   Console do Firebase → projeto orst-hub → Hosting → "Começar" (se ainda não estiver ativo).

## Publicar

Automático: a cada hora o workflow **Site unificado ORST** confere se o CAFÉ ou o Dona têm versão nova
(e publica só se houver), e também roda quando o Hub é atualizado. Para publicar na hora:
GitHub → orst-hub → Actions → **Site unificado ORST** → Run workflow.
A versão publicada fica registrada em `orst-hub.web.app/versao.json`.

## Ao trocar para domínio próprio (ex.: orst.com.br)

1. Firebase → orst-hub → Hosting → Adicionar domínio personalizado (segue as instruções de DNS do Registro.br).
2. Adicionar o domínio nos Domínios autorizados do orst-cafe e do orst-dona (passo 3) e nas chaves de IA (passo 4).
3. Nada muda no código: links de indicação do CAFÉ e de agendamento do Dona usam o endereço em que o app está aberto.

## Transição dos clientes

- Os endereços antigos continuam no ar. Não desligue nem redirecione antes de avisar os clientes.
- No endereço novo, cada cliente precisa **entrar com login uma vez** e, se usa o app instalado no celular,
  **instalar de novo** a partir do endereço novo.
- Links públicos do Dona já divulgados (`orst-dona.web.app/nome-do-negocio`) continuam funcionando.
