# Como testar antes de publicar

Há dois lugares de teste. Nos dois aparece uma **faixa vermelha** no topo e
**nada é gravado na nuvem**: o app lê os seus dados oficiais, mas tudo o que você
mudar fica só naquele navegador. O botão **"Recomeçar com os dados oficiais"**
apaga as mudanças do teste.

| Onde | Como abrir |
|---|---|
| 💻 No seu PC | Na pasta do orst-hub (GitHub Desktop, ramo `teste`), dê dois cliques em **ABRIR TESTE.bat**. Abre `http://localhost:5500`. Para desligar, feche a janela preta. |
| 🌐 Online | Endereço `orst-hub--teste-….web.app` (aparece em GitHub → Actions → última execução do ramo `teste`). Vale 30 dias e é renovado a cada atualização. |

## Fluxo
1. As mudanças vão primeiro para o ramo **`teste`**.
2. Você testa (no PC ou online).
3. Você diz **"pode publicar"** → a mesma versão vai para o `main` → site oficial.

O CAFÉ e o Dona não entram no teste online (só o Hub).
