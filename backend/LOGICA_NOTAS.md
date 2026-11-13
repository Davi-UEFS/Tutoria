# Lógica atual das notas

Este documento descreve o comportamento atual do backend.

## 1. Nota do tutor

A nota das rubricas, na escala de 0 a 10, é:

`notaRubricas = soma(percentual da rubrica × peso do critério) / 1000`

São usados os pesos da sessão. Em sessões legadas sem configuração própria, os pesos atuais da turma são copiados na primeira avaliação.

Se o aluno tem um papel com nota fixa:

`notaComPapel = notaFixa + notaTutor × (10 − notaFixa) / 10`

`notaTutorSessao` é a nota das rubricas. Sem papel, `notaComPapel = notaTutorSessao`. O papel não gera nota sozinho: sem avaliação do tutor, o resultado continua `null`.

O papel é aplicado na composição da nota final e no campo de resposta `notaComPapel`, sem alterar a nota do tutor armazenada. Trocar ou remover o papel não acumula a nota fixa. Não existe coluna adicional para rubricas.

## 2. Autoavaliação e pares

- **Autoavaliação:** nota enviada pelo aluno; se retificada pelo tutor, vale a nota retificada.
- **Pares:** média simples das notas recebidas dos colegas, excluindo a autoavaliação. Avaliações ainda não enviadas não contam como zeros individuais.
- Em andamento, componentes ainda sem envio permanecem `null`.
- Na conclusão, autoavaliação habilitada não enviada vale **0**, inclusive em ausência sem justificativa. Falta justificada é excluída.
- Na conclusão, pares habilitado sem nenhum voto recebido vale **10**. Havendo votos, usa somente a média dos votos enviados: voto em branco não gera uma nota individual. Uma nota zero enviada explicitamente conta normalmente.
- Esses valores são gravados nos componentes da participação, sem criar avaliações artificiais. A cada recálculo, os envios originais são consultados; reabrir a sessão remove os padrões de fechamento e volta ao cálculo provisório.
- Componentes desabilitados ou de uma participação com falta justificada ficam `null` e não entram na composição.

## 3. Nota final da sessão

As condições abaixo são verificadas nesta ordem:

| Condição | Nota final |
|---|---|
| Falta justificada | `null`: fica fora da média |
| Ausência sem justificativa | `0,00`: entra na média |
| Presente, sem nota do tutor | `null`: avaliação pendente |
| Presente, com nota do tutor | Média ponderada dos componentes |

Na média ponderada, o componente do tutor usa a nota com papel:

`final = soma(nota × peso) / soma dos pesos considerados`

Para autoavaliação e pares:

| Situação do componente | Tratamento |
|---|---|
| Desabilitado | Ignora nota e peso |
| Habilitado, com nota | Inclui nota e peso |
| Habilitado, sem nota, sessão em andamento | Ignora nota e peso |
| Autoavaliação habilitada, sem envio, sessão concluída | Usa zero e inclui o peso |
| Pares habilitado, sem votos, sessão concluída | Usa 10 e inclui o peso |

Os padrões de fechamento são aplicados apenas ao status `CONCLUIDA`. Em andamento, a nota é provisória e muda com as edições e os envios.

**Exemplo:** tutor `8`, pesos tutor/auto/pares `60/20/20`, auto e pares habilitados e sem notas:

- Em andamento: `8 × 60 / 60 = 8,00`.
- Concluída: `(8 × 60 + 0 × 20 + 10 × 20) / 100 = 6,80`.

Se a soma dos pesos considerados for zero, retorna a nota do tutor com papel.

## 4. Médias e relatórios

**Regra geral: zero entra na média; `null` não entra na soma nem na contagem.**

| Resultado | Como é calculado |
|---|---|
| Nota consolidada do problema | Média das notas finais não nulas das sessões concluídas |
| Resumo do problema | Médias das sessões concluídas com chamada realizada, excluindo faltas justificadas |
| Média do aluno na turma | Média das notas finais elegíveis das sessões da turma; não é a média das médias dos problemas |
| Média dos alunos em uma sessão | Média das notas finais não nulas da sessão; consulta exige conclusão e chamada realizada |
| Média final da turma no histórico | Média das médias individuais dos alunos com inscrição ativa, ignorando alunos sem média |

Os resumos calculam separadamente as médias de tutor, autoavaliação, pares e nota final, cada uma com sua própria contagem de notas não nulas. A média do tutor usa a nota das rubricas, sem papel. Os resumos não verificam a habilitação dos componentes antes de agregar valores armazenados; o recálculo da sessão limpa os componentes desabilitados.

Após o recálculo de uma sessão concluída, os padrões de fechamento (autoavaliação 0 e pares 10) também entram nas médias desses componentes. Faltas justificadas continuam excluídas.

Sem notas elegíveis, a média é `null`. Exceções: a consulta da média de uma sessão lança erro de negócio; a consolidação do problema remove o registro existente quando não restam notas.

O total de sessões do resumo inclui as participações retornadas, mesmo as que não entram nas médias. Na média da turma, cada aluno tem o mesmo peso, independentemente da quantidade de sessões com nota.

## 5. Precisão e distinções a preservar

- Os cálculos usam duas casas decimais e arredondamento `HALF_UP` nas etapas de divisão. Existem arredondamentos intermediários.
- O total das rubricas é calculado antes de arredondar cada contribuição individual.
- A média final da turma utiliza médias individuais já arredondadas.
- A nota consolidada do problema e o resumo consultado usam caminhos distintos: o resumo também exige chamada realizada e exclui explicitamente faltas justificadas. Unificá-los exige definir qual regra deve prevalecer.

## 6. Responsabilidades e dados anteriores

- `AvaliacaoSessaoService` valida e salva as rubricas escolhidas e seus pesos. Para preencher o valor individual obrigatório de cada critério, chama `CalculoNotaService.calcularNotaCriterio` antes de salvar.
- `AvaliacaoParService` valida e salva autoavaliações, votos dos pares e retificações.
- `CalculoNotaService.recalcularNotaSessao` recebe a participação em memória, busca os critérios e avaliações registrados, calcula a nota do tutor, autoavaliação, pares e nota final e salva a participação. Sem critérios registrados, a nota do tutor fica pendente (`null`).
- `CalculoNotaService.calcularNotaComPapel` é usado tanto na composição final quanto na resposta da avaliação. O papel não altera a nota das rubricas armazenada.
- Os registros de avaliação e as notas derivadas são salvos na mesma transação. Não é necessário buscar novamente a participação para alterar seus campos.

Fluxo do tutor: validar escolhas → calcular e salvar contribuições individuais → recalcular o total a partir dos critérios registrados → atualizar e salvar a participação. O total usa `pesoCriterioMomento`, preservando o peso usado na avaliação.

Os métodos públicos existentes de recálculo da sessão e do problema foram mantidos. Os cálculos das médias dos relatórios continuam nos serviços atuais, para uma próxima etapa.

A estrutura da entidade e a configuração do Hibernate/Flyway permanecem como antes. A nota do tutor armazenada continua sendo somente a nota das rubricas.

As notas finais históricas não são recalculadas em massa automaticamente. Uma nova avaliação, alteração da chamada ou atualização da sessão dispara o recálculo pelas regras novas. Até esse recálculo, consultas que leem diretamente os valores antigos persistidos podem continuar mostrando os resultados anteriores.
