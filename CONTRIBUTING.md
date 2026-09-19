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

## CI/CD: o que é

CI/CD é a prática de automatizar a integração do código e o deploy (colocar no ar).

### Actions

Actions são ferramentas do Github para automação. Elas leem um workflow (yaml) e realizam os passos numa máquina em nuvem.
É quase um agente rodando comandos em terminal. Temos 3000 minutos por mês para utilizar as ações.

### CI: Integração Contínua (Continuous Integration)

Consiste em integrar o código de todo mundo com frequência, em mudanças pequenas, e verificar automaticamente se ainda funciona.

A cada push/PR, uma Action:

1. Baixa o código.
2. Instala as dependências.
3. Compila o projeto (build).
4. Roda os testes.
5. Devolve um resultado: ✅ passou ou ❌ falhou.

Os testes não ficam no arquivo do CI. Eles se encontram na pasta de testes do backend/frontend. O workflow apenas roda o comando de testes
e o Maven/Vitest se encarrega de procurar esses arquivos.

### CD: Entrega/Implantação Contínua (Continuous Delivery / Deployment)

Depois que o código passa no CI e é mergeado, o processo de publicá-lo também é automático.

Uma Action:

1. Segue o workflow do CI
2. Acessa as variáveis de ambiente para autenticação.
3. Dispara o deploy

**No nosso projeto:**

- Frontend: publicado no Vercel.
- Backend: publicado no Render.


## Testes
- Ao abrir o PR, inclua alguns testes básicos da funcionalidade que você implementou (não precisa cobrir todos os casos).
- Esses testes rodam automaticamente no CI a cada push (as Actions).
- Eu vou revisar os testes do PR (se deixou passar algum caso ou coisa do tipo), e escrever testes de integração/end-to-end que envolvem mais de uma parte do sistema. (Ex: back com bd)
- Se não tiver com tempo para escrever o teste básico, avisa no PR. Vou tentar entender o código/mudanças e fazer alguns.

