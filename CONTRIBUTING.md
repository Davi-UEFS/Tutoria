# Como contribuir

## Branches
- `main` deve estar sempre estável e protegida. Não commita direto nela.
- Crie um branch da `main` com base no que vai fazer, por exemplo: `feature/nome-da-tarefa` ou `fix/nome-do-bug`.

## Commits
Convenção simples: `tipo: descrição`.
Caso tenha feito muitas mudanças, favor fazer commits individuais
para elas. Ou seja, nada de mudar 300 arquivos e dar `git add .` no final.

Exemplos:
- `feat: adiciona cadastro de usuário`
- `fix: gerar código da sala`
- `test: adiciona teste do UsuarioService`
- `docs: atualiza README`

## Como funciona o CI

Toda vez que você dá push numa branch com PR aberto pra `main` (ou faz merge na `main`), dois workflows rodam automaticamente:

- **Backend CI:** só dispara se algo mudou em `backend/**`. Instala o JDK 21, roda `mvn clean verify` (compila + roda os testes).
- **Frontend CI:** só dispara se algo mudou em `frontend/**`. Instala o Node, roda `npm ci`, `npm run build` e os testes.

Você vê o resultado na aba **Actions** do repositório, ou direto embaixo do seu Pull Request (aparece ✅ ou ❌).

Se der ❌: clique pra abrir o log, veja qual passo falhou (geralmente um teste quebrado) e corrija antes de pedir revisão. Não faça o merge com o CI falhando.

## Pull Requests
1. Confirme que os testes básicos passam localmente antes de abrir o PR.
2. Abra o PR para `main`.
3. Descreva o que mudou.
4. Espere pelo menos 1 aprovação (se quiserem eu tiro isso) e o CI verde antes de fazer o merge.

### Drafts
Se você quer abrir um PR ainda incompleto para testar as mudanças no CI, crie um Draft PR.
Ele funciona como um rascunho:você pode continuar commitando e o CI roda normalmente a cada push, mas o GitHub bloqueia o
merge enquanto ele estiver como draft. Quando terminar, clique em "Ready for review" e
aguarde os requisitos normais (aprovação + CI verde) para o merge.

<img width="1024" height="512" alt="gif" src="https://github.com/user-attachments/assets/941da6da-3bc5-473c-aa17-4b50522b05ad" />

## Testes
- Ao abrir o PR, inclua alguns testes básicos da funcionalidade que você implementou (não precisa cobrir todos os casos).
- Esses testes rodam automaticamente no CI a cada push (as Actions).
- Eu vou revisar os testes do PR (se deixou passar algum caso ou coisa do tipo), e escrever testes de integração/end-to-end que envolvem mais de uma parte do sistema. (Ex: back com bd)
- Se não tiver com tempo para escrever o teste básico, avisa no PR. Vou tentar entender o código/mudanças e fazer alguns.
