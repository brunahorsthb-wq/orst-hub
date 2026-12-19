# CLAUDE.md — orst-hub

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
