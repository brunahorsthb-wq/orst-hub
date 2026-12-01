# Teste das regras do Firestore (orst-hub)

`firestore.rules` (na raiz) é a cópia oficial das regras publicadas no Console do Firebase.
Sempre que mudar as regras, atualize esse arquivo e rode o teste — ele usa o simulador
local do Firebase, sem tocar no banco de verdade.

```bash
cd testes/regras
npm init -y && npm i firebase-tools@13.29.1 @firebase/rules-unit-testing@3.0.4 firebase@10.12.2
echo '{"firestore":{"rules":"../../firestore.rules"},"emulators":{"firestore":{"port":8085}}}' > firebase.json
npx firebase emulators:exec --only firestore --project orst-hub-teste "node teste.mjs"
```

Precisa de Java 11+ instalado. Resultado esperado: todas as verificações "PASSOU".
