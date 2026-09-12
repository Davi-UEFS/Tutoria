# Tutoria
Projeto de Engenharia de Software do curso de Eng. de Computação da UEFS. Tutoria é um web-app para auxiliar tutores no processo de avaliação de sessões Problem Based Learning (PBL).

# Boas práticas

## Branches
- `main` deve estar sempre estável e protegida — não commita direto nela.
- Crie um branch da `main` com base na tarefa, por exemplo: `feature/nome-da-tarefa` ou `fix/nome-do-bug`.

## Commits
Convenção simples: `tipo: descrição curta`.
Caso tenha feito muitas mudanças, favor fazer commits individuais
para elas. Ou seja, nada de mudar 300 arquivos e dar `git add .` no final.

Exemplos:
- `feat: adiciona cadastro de usuário`
- `fix: corrige cálculo de desconto`
- `test: adiciona teste do UsuarioService`
- `docs: atualiza README`

## Pull Requests
1. Confirme que os testes básicos passam localmente antes de abrir o PR.
2. Abra o PR para `main`.
3. Descreva o que mudou.
4. Espere pelo menos 1 aprovação e o CI verde antes de fazer o merge.

## Testes
- Ao abrir o PR, inclua alguns testes básicos da funcionalidade que você implementou (não precisa cobrir todos os casos).
- Esses testes rodam automaticamente no CI a cada push — é ele quem confirma que continuam passando.
- Eu vou revisar os testes do PR (se deixou passar algum caso ou coisa do tipo), e escrever testes de integração/end-to-end que envolvem mais de uma parte do sistema. (Ex: back com bd)
- Se não tiver com tempo para escrever o teste básico, avisa no PR. Vou tentar entender o código/mudanças e fazer alguns.
