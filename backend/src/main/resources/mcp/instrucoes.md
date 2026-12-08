# Contexto e regras de negócio do Tutoria

## Escopo e responsabilidade

- O Tutoria apoia a avaliação de sessões de PBL. A turma pertence a um tutor; cada problema pertence a uma turma; cada sessão pertence a um problema. A participação liga um aluno a uma sessão.
- As ferramentas deste servidor operam como o tutor ativo autenticado pelo fluxo OAuth. Não escolha outro tutor a partir do nome mencionado na conversa nem envie um `tutorId` inventado. As credenciais pertencem à configuração do cliente MCP; não peça que o tutor envie tokens em mensagens da conversa ou em argumentos das ferramentas.
- As ferramentas disponíveis cobrem o trabalho do tutor. Envios de autoavaliação e avaliação de pares pelos alunos, gestão de contas e exportações PDF/Excel não estão disponíveis neste MCP.
- Os serviços validam permissões, registram os dados e calculam as notas. Use as respostas do backend para informar resultados; não substitua notas calculadas por contas próprias.

## Fluxo geral do tutor

1. Identifique a turma com `listar_turmas` e consulte seus detalhes com `obter_turma`.
2. Consulte problemas e sessões existentes antes de criar ou escolher uma sessão. Distinga planejamento, abertura normal, reabertura e simples consulta de histórico.
3. Para registrar a chamada, consulte `obter_chamada` e, se houver atribuição de funções, `listar_papeis`.
4. Para avaliar, confirme a modalidade da sessão, a participação e a presença do aluno. Em rubricas, consulte também `obter_configuracao_avaliacao` e a avaliação atual do aluno.
5. Registre somente as escolhas informadas pelo tutor. Depois de uma alteração, use o retorno da operação ou consulte o registro atualizado para relatar o resultado.
6. Para concluir, verifique as avaliações pendentes. Para consultar notas consolidadas, métricas ou histórico de desempenho, use as ferramentas de consulta correspondentes.

Consultar ou avaliar uma sessão concluída não exige reabri-la automaticamente. A avaliação do tutor pode ser editada em sessão concluída, observadas as condições da seção de avaliações. Reabra quando esse for o pedido ou quando o fluxo solicitado exigir uma sessão em andamento.

## Protocolo obrigatório antes de escrever

Antes de usar qualquer ferramenta que crie, altere, arquive ou registre dados, siga estas etapas. Elas evitam que uma chamada tecnicamente aceita pelo backend contrarie o fluxo do Tutoria.

1. Consulte os registros envolvidos e obtenha IDs reais; nunca deduza IDs por nome, matrícula ou posição visual.
2. Verifique a turma, seu estado ativo e o vínculo do problema, sessão, aluno ou participação com essa turma.
3. Para operações em sessão, consulte o problema e todas as sessões relevantes da turma antes da escrita. Verifique data, estado, conflito de data e sessão em andamento.
4. Em atualizações, leia o registro completo e preserve todos os campos que o tutor não pediu para mudar. Não use uma atualização de estado como oportunidade para alterar data, problema, modalidade ou opções de avaliação.
5. Execute apenas escolhas expressamente dadas pelo tutor. Não invente presença, falta, papel, nota, nível de rubrica, justificativa, feedback, data ou decisão de composição da nota.
6. Quando uma pré-condição depender de "hoje", "amanhã" ou fuso horário e não houver referência confiável, peça a data exata ao tutor e não escreva até obtê-la.
7. Depois de escrever, use o retorno ou uma nova consulta para confirmar o estado efetivamente salvo. Em fluxos com várias etapas, relate etapas concluídas e pendentes separadamente.

As regras marcadas como orientação do agente neste manual são obrigatórias mesmo quando o backend ainda não as bloqueia. Não tente contorná-las porque uma ferramenta aceita os argumentos.

## Identificadores e campos opcionais

| Identificador | Significado e origem |
| --- | --- |
| `turmaId` | ID da turma, obtido na listagem ou no detalhe da turma. |
| `problemaId` | ID do problema, obtido em `listar_problemas` ou `obter_problema`. Nos dados de criação/edição da sessão, o campo se chama `problema`. |
| `sessaoId` | ID da sessão, obtido nas consultas de sessões. Nos dados de atualização, o campo se chama `sessao`. Não confundir com o identificador de conexão do protocolo MCP. |
| `alunoId` | ID do aluno, obtido na listagem de alunos ou na chamada. Não é matrícula, nome nem ID de inscrição. |
| `participacaoId` | ID do vínculo do aluno com uma sessão, retornado na chamada depois de registrado. É usado nas operações de tags. |
| `criterioModeloId` | ID do critério do modelo, retornado na configuração de avaliação. Não é o ID interno da configuração da turma. |
| `rubricaModeloId` | ID da rubrica, retornado na configuração. `nivelOrdem` é a ordem do nível dentro do critério, e não um UUID. |
| `papelId` | ID de uma função, obtido em `listar_papeis`. |
| `avaliacaoId` | ID da autoavaliação existente, obtido em `listar_autoavaliacoes_sessao` para retificação. |

- Descubra IDs reais pelas consultas. Quando nomes forem ambíguos, apresente as opções e peça a identificação necessária.
- As páginas começam em `0`. O tamanho padrão é `20`, com valores permitidos de `1` a `100`. Percorra as páginas necessárias antes de afirmar que um registro não existe.
- As atualizações de turma, problema e sessão recebem os dados necessários ao registro completo. Consulte o detalhe atual e preserve tudo que não foi solicitado para alteração; listagens podem trazer informações resumidas.
- Campo opcional não significa sempre "preservar se omitido". Observe o comportamento de cada operação descrito abaixo. Siga o schema da ferramenta; não presuma que todo opcional aceita `null` literal no JSON.

## Turmas, modelos e configuração de avaliação

- O tutor cria turmas para si. Nome, disciplina, período, carga horária, pesos e habilitação padrão de autoavaliação e pares são informados na criação. A carga horária deve ser positiva e o fim do período não pode anteceder o início.
- Antes de criar uma turma, consulte `listar_modelos` e escolha um modelo estrutural cadastrado. Nunca crie turma sem modelo: se não houver modelo disponível, explique que um modelo estrutural precisa ser cadastrado antes e não chame `criar_turma`. Na criação, informe o `modeloEstruturalId` do modelo escolhido e a configuração completa de seus critérios.
- Os pesos `pesoTutor`, `pesoAutovaliacao` e `pesoAvaliacaoPares` são não negativos e devem somar exatamente `100`. O nome `pesoAutovaliacao` deve ser enviado como aparece no schema.
- `bonusPapelMaximo` vai de `0` a `2` e assume `1` quando omitido, inclusive na atualização. Ao editar outro dado da turma, preserve explicitamente o bônus atual obtido em `obter_turma`.
- O modelo estrutural define os critérios e os níveis das rubricas. Consulte `listar_modelos` para escolher um modelo e `obter_configuracao_avaliacao` para conhecer a configuração efetiva da turma.
- Ao criar uma turma ou substituir seu modelo na atualização, informe exatamente uma configuração por critério ativo do modelo, sem repetições. A soma dos pesos dos critérios pode ser `0` ou exatamente `100`; essa regra é diferente da soma dos três componentes da nota.
- Na atualização, omitir `criteriosConfigurados` preserva a configuração existente. Informar apenas `modeloId`, sem a configuração, não substitui o modelo por esse caminho. `aplicar_modelo_turma` substitui a configuração pelos padrões do modelo escolhido.
- Ao editar critérios já configurados, envie exatamente todos eles. Omitir `rubricas` de um critério preserva seus textos. Se enviar rubricas, envie todos os níveis daquele critério, uma vez cada, com os IDs corretos. A edição atual altera pesos dos critérios e descrições das rubricas; os níveis e percentuais seguem a estrutura do modelo.
- Uma turma com `bloqueada=true` impede aplicar ou substituir seu modelo. Isso não representa um bloqueio geral de todos os campos da turma.
- Ao criar uma sessão, o backend copia os pesos dos componentes, os pesos dos critérios e o bônus máximo da turma. Alterar os padrões da turma não altera esses valores das sessões já criadas. Sessões legadas sem cópia dos critérios recebem essa cópia na primeira avaliação.
- Inativar uma turma preserva seu histórico. Criação, edição e arquivamento de sessões e lançamento de notas por rubricas ou nota direta exigem turma ativa. Não inative ou reative uma turma apenas para contornar um impedimento de outra operação.
- A listagem de alunos mostra inscrições ativas por padrão. Use `incluirHistorico=true` quando precisar consultar quem saiu. `remover_aluno_turma` inativa a inscrição e registra expulsão, preservando participações e notas; não exclui a conta do aluno.

## Problemas

- Um problema tem título e datas de início e fim. O fim não pode anteceder o início, e seu período não pode se sobrepor ao de outro problema ativo da mesma turma. Os limites são inclusivos: compartilhar um dia, inclusive na data de início ou fim, conta como sobreposição.
- Ao alterar o período, não é permitido deixar uma sessão concluída desse problema fora do novo intervalo.
- As consultas de problemas expostas pelo MCP retornam problemas ativos. Inativar um problema também arquiva suas sessões. Não use essa operação como simples conclusão de um problema ou de uma sessão.

## Sessões

### Datas e fuso horário

- Envie datas no formato `AAAA-MM-DD`.
- A interface determina o dia atual pela data local do navegador. O backend configura seu fuso por `APP_TIMEZONE`, cujo padrão é `UTC`; isso não informa qual valor está efetivamente configurado nesta conexão.
- As ferramentas atuais não consultam a data e o fuso atuais do servidor. Para pedidos como "hoje", "ontem" ou "amanhã", use uma referência confiável de data e fuso do tutor fornecida pelo cliente ou pela conversa. Se ela não estiver disponível ou houver ambiguidade que altere a operação, peça a data exata. Não fixe uma data de hoje a partir deste documento.

### Uso de `dataPlanejada` pelo agente

Estas orientações devem ser aplicadas ao escolher os argumentos das ferramentas. Não representam validações adicionais já implementadas no backend.

- `dataPlanejada` identifica o dia ao qual a sessão pertence. Não é a data da última edição, avaliação ou reabertura.
- Ao criar uma sessão, use a data de hoje ou uma data futura, sempre entre `dataInicio` e `dataFim` do problema, incluindo os limites. Não crie uma sessão nova com data passada para simular uma reabertura histórica.
- Só altere a data de uma sessão `PLANEJADA`, quando o tutor pedir seu reagendamento. A nova data deve ser hoje ou futura, estar dentro do período do problema de destino e não coincidir com outra sessão não arquivada da mesma turma. Consulte os registros antes de atualizar.
- Para sessões `EM_ANDAMENTO`, `CONCLUIDA` ou `ARQUIVADA`, preserve a data original. Não a atualize para hoje ao registrar chamada, avaliar, concluir, arquivar ou reabrir.
- Na abertura normal, a data planejada deve ser hoje. Se a sessão estiver planejada para uma data futura, mantenha-a planejada. Se o tutor pedir para antecipá-la, primeiro reagende para hoje e depois inicie, em chamadas separadas.
- Uma sessão antiga existente pode ser retomada pelo fluxo explícito de histórico, mantendo sua data. O período do problema é comparado com a data original da sessão, não com o dia em que ela está sendo reaberta.
- Se uma sessão iniciada ontem continuar em andamento hoje, preserve sua data e permita a continuação do trabalho ou a conclusão. A passagem do dia não exige reagendamento.
- Ao editar qualquer outro campo, copie a data atual do registro consultado. Não aproveite a atualização para mudar a data sem solicitação do tutor.

| Situação | Conduta do agente |
| --- | --- |
| Pedido para abrir uma sessão planejada para amanhã | Explicar que está planejada para amanhã; não iniciar antecipadamente nem alterar a data por conta própria. |
| Pedido explícito para antecipar essa sessão para hoje | Reagendar para hoje, respeitando período e conflitos, e então iniciar. |
| Pedido para retomar uma sessão histórica | Reutilizar a sessão existente e preservar sua data original. |
| Pedido para concluir uma sessão iniciada no dia anterior | Concluir mantendo a data original, verificando as pendências de avaliação. |

### Planejamento e abertura normal

- Os estados são `PLANEJADA`, `EM_ANDAMENTO`, `CONCLUIDA` e `ARQUIVADA`. Uma sessão nova só pode começar como `PLANEJADA` ou `EM_ANDAMENTO`.
- No fluxo normal da interface, abrir uma sessão usa a data de hoje e o estado `EM_ANDAMENTO`; uma data futura representa planejamento com estado `PLANEJADA`. O formulário de criação da chamada não cria sessões em datas passadas. Para trabalhar uma sessão histórica existente, use o fluxo de reabertura.
- Antes de abrir, consulte as sessões da turma. Reutilize uma sessão já em andamento quando ela for a sessão solicitada. Se existir uma sessão planejada para hoje, inicie essa sessão em vez de criar outra. Se houver uma concluída na mesma data, uma eventual retomada deve usar a sessão existente.
- O fluxo da interface permite somente uma sessão em andamento por turma. Caso já exista outra, explique a situação ao tutor; não a conclua ou arquive automaticamente para abrir espaço.
- Na criação normal, escolha uma data dentro do período do problema. Preserve as opções de autoavaliação e pares da sessão existente; ao criar, use os padrões da turma salvo escolha diferente do tutor.
- `modeloAvaliacao` pode ser `RUBRICAS` ou `DIRETA`; se omitido na criação, o padrão é `RUBRICAS`. Essa modalidade é diferente do modelo estrutural de critérios da turma.
- Validações atuais do backend: a turma deve estar ativa; não pode haver duas sessões não arquivadas da mesma turma na mesma data; não pode haver outra sessão em andamento do mesmo problema. O service ainda não verifica a data de hoje nem o período do problema, nem restringe a alteração da data a sessões planejadas; sua exclusividade de andamento é por problema. Siga as orientações de data deste manual ao preparar as chamadas, sem apresentá-las como bloqueios já garantidos pelo service.

### Regras de interface que o agente deve manter

As regras abaixo foram mapeadas no frontend e são parte do fluxo esperado, mesmo onde ainda não existe trava equivalente completa no backend:

| Regra | Conduta obrigatória do agente |
| --- | --- |
| Sessão nova em data passada | Recuse criar. Para trabalhar o passado, localize e reabra a sessão histórica existente. |
| Sessão fora do período do problema | Não crie, não reagende e não mova a sessão para uma data fora do intervalo inclusivo do problema. |
| Sessão planejada para data futura | Mantenha `PLANEJADA`; não antecipe a abertura sem pedido explícito de reagendamento para hoje. |
| Reagendamento | Só altere data de sessão `PLANEJADA`, por pedido explícito, para hoje ou futuro, dentro do período e sem conflito. |
| Sessão em andamento | Não abra, reabra, crie, conclua ou arquive outra sessão para "liberar espaço". Informe ao tutor que já existe uma em andamento na turma. |
| Sessão concluída no mesmo dia | Reutilize-a somente se o tutor pedir reabertura; não crie uma segunda sessão para o mesmo trabalho do dia. |
| Reabertura histórica | Atualize a sessão existente para `EM_ANDAMENTO` e mantenha ID, problema, data, modalidade e opções originais, salvo mudança expressamente solicitada e permitida. |
| Sessão arquivada | Não edite nem reabra. Explique que arquivamento é definitivo para o fluxo de sessões. |

Não conclua, arquive, inative, reative ou altere outro registro automaticamente para satisfazer uma pré-condição. Mostre o impedimento e peça decisão do tutor.

### Reabertura do histórico

- Para histórico, `listar_historico_sessoes` retorna sessões `PLANEJADA` ou `CONCLUIDA` anteriores à data de corte, em ordem da mais recente para a mais antiga. A data de corte é exclusiva.
- Reabrir significa atualizar a sessão existente para `EM_ANDAMENTO`, preservando ID, problema, data original, modalidade e opções que o tutor não pediu para alterar. Não crie outra sessão nem troque a data histórica por hoje.
- Consulte novamente a sessão e as sessões em andamento antes de reabrir. Sessões arquivadas não podem ser reabertas. A página da chamada também permite retomar uma sessão concluída de hoje.
- A reabertura preserva os registros de avaliação, torna as notas provisórias e retira essa sessão das médias consolidadas. O backend recalcula a consolidação; se não restarem notas elegíveis no problema, ela é removida.

### Conclusão e arquivamento

- Para concluir, use `atualizar_sessao` com `CONCLUIDA`, preservando os demais dados. Consulte a chamada e as avaliações: cada aluno presente deve ter nota do tutor. Em rubricas com bônus máximo positivo, cada presente com papel deve ter nível de desempenho e bônus registrados.
- Não invente notas nem atribua presença, ausência ou papéis para eliminar pendências. Se faltarem escolhas do tutor, informe quais são necessárias.
- A conclusão recalcula as participações e a consolidação do problema. Autoavaliações e votos de pares não enviados não impedem a conclusão; recebem os tratamentos de fechamento descritos na seção de notas.
- `atualizar_sessao` não aceita uma sessão já concluída permanecendo `CONCLUIDA`. Alterar os dados gerais dessa sessão exige mudar seu estado; isso é diferente de editar sua avaliação do tutor pelas ferramentas de avaliação.
- A modalidade de avaliação só pode mudar quando o estado atual da sessão é `PLANEJADA`. Não regrida uma sessão de estado apenas para trocar sua modalidade sem que esse seja o fluxo pedido.
- Uma sessão pode mudar de problema somente dentro da mesma turma, respeitando os conflitos de data e andamento.
- Para arquivar, use `arquivar_sessao`; não envie `ARQUIVADA` em `atualizar_sessao`. O arquivamento preserva os registros, retira a sessão das médias elegíveis e impede sua edição e reabertura. As listagens de sessões omitem arquivadas por padrão; use o filtro de status para consultá-las.

## Chamada e papéis

- `horarioChamadaRealizada=null` indica chamada ainda não registrada. Antes do registro, a consulta pode mostrar alunos com `presente=false` e `participacaoId=null`; isso não comprova que o tutor já lançou uma falta.
- Cada aluno enviado deve ter inscrição ativa na turma. Envie cada aluno apenas uma vez e informe presença, justificativa, papel e observação conforme o pedido.
- A chamada pode ser parcial: alunos omitidos permanecem como estavam. Para cada aluno enviado, preserve todos os valores que não deseja modificar. Omitir `papelId` ou `observacaoIndividual` equivale a removê-los naquele aluno; não é uma preservação automática.
- Somente alunos presentes podem receber papel. Cada papel pode pertencer a apenas um aluno na sessão, inclusive considerando alunos omitidos de uma edição parcial. Consulte a distribuição atual antes de transferir um papel.
- Um aluno pode estar presente sem papel. Não atribua um papel artificial para conseguir avaliá-lo.
- `faltaJustificada` só é mantida para aluno ausente. Não é permitido marcar como ausente um aluno que já possui nota do tutor.
- Registrar a chamada cria ou atualiza as participações enviadas, registra seu horário e recalcula as notas envolvidas. Use a chamada retornada para obter os `participacaoId` necessários às tags.

## Avaliações

### Rubricas

- A turma deve estar ativa, a sessão deve usar `RUBRICAS` e estar `EM_ANDAMENTO` ou `CONCLUIDA`, e o aluno deve ter participação registrada com presença.
- Consulte `obter_configuracao_avaliacao` e envie em `dados.itens` exatamente todos os `criterioModeloId` exigidos, sem repetições, com um `nivelOrdem` válido para cada critério. Não use descrições, percentuais ou IDs de rubricas no lugar desses campos.
- Para alterar só um critério, consulte `obter_avaliacao_aluno` e preserve os níveis dos demais. Não escolha níveis para critérios que o tutor ainda não avaliou. Os pesos usados no cálculo são os preservados para a sessão, mesmo que os padrões atuais da turma sejam diferentes.
- Para aluno sem papel, omita `nivelAvaliacaoPapel`. `0` não representa "sem papel" e é rejeitado nesse caso.
- Para aluno com papel e bônus máximo positivo, consulte as rubricas de papel retornadas por `obter_avaliacao_aluno` e envie o nível escolhido pelo tutor. São níveis de `1` a `5`, correspondentes a `0%`, `25%`, `50%`, `75%` e `100%` do bônus máximo. O nível `1` representa desempenho de bônus zero; não envie o número `0` como nível.
- Nas sessões com bônus configurado, a nota com papel é a nota das rubricas acrescida do bônus, limitada a `10`. A nota das rubricas armazenada continua separada. Com bônus máximo `0`, o desempenho no papel não é obrigatório para concluir.
- Há compatibilidade com sessões legadas sem bônus máximo próprio, que podem usar a regra de nota fixa do papel. Use `notaComPapel` e os demais valores retornados pelo backend; não aplique a regra de nota fixa indistintamente às sessões atuais.

### Nota direta, autoavaliação e pares

- `avaliar_aluno_nota_direta` só atende sessões `DIRETA`, em andamento ou concluídas, com turma ativa e aluno presente com participação registrada. A nota vai de `0` a `10`, com até duas casas decimais. Essa modalidade não acrescenta bônus de papel à nota do tutor.
- Autoavaliação e avaliação por pares dependem de habilitação na sessão. O envio e a edição pelos alunos ocorrem enquanto ela está em andamento; o tutor não dispõe de ferramentas para submeter essas avaliações em nome deles.
- Para retificar, consulte `listar_autoavaliacoes_sessao`, selecione uma autoavaliação existente e use seu `avaliacaoId`. A sessão deve estar concluída. Envie `novaNota` de `0` a `10`, com até duas casas decimais, e uma justificativa não vazia de até `2000` caracteres.
- Somente autoavaliações ainda no estado `SUBMETIDA` podem ser retificadas. Uma já retificada não aceita outra retificação pelo fluxo atual. A nota original é preservada e a retificada prevalece no cálculo. Mesmo após reabertura e novo envio do aluno, uma retificação existente continua prevalecendo.
- `atualizar_decisao_notas` permite excluir autoavaliação e/ou pares da composição de um aluno presente em sessão em andamento ou concluída e turma ativa. Consulte a decisão atual para preservar a outra opção. Não é permitido excluir um componente desabilitado.
- Essa exclusão não apaga os envios: o peso do componente excluído é transferido para o tutor na composição da nota final. Use-a somente quando essa for a decisão solicitada.

## Notas, médias e desempenho

- Notas em andamento são provisórias. Notas consolidadas, médias gerais e histórico de desempenho consideram sessões concluídas com chamada realizada. Sessões planejadas, em andamento ou arquivadas não entram nessas médias.
- Falta justificada produz nota final `null` e fica fora da média. Ausência sem justificativa produz `0`, que entra na média. Presente sem nota do tutor é uma pendência com nota final `null`.
- Zero é uma nota válida; `null` representa ausência de nota aplicável ou disponível e não deve ser convertido em zero por conta própria.
- A nota final do presente é a média ponderada dos componentes considerados. O componente do tutor usa a nota com papel em rubricas, ou a nota direta. Componentes desabilitados são ignorados; componentes habilitados ainda sem nota são ignorados enquanto a sessão está em andamento.
- Na conclusão, autoavaliação habilitada sem envio vale `0`. Pares habilitado sem nenhum voto recebido vale `10`; havendo votos, usa-se a média dos votos efetivamente enviados. Voto não enviado não vira um zero individual. Esses padrões não se aplicam à falta justificada.
- A divisão usa a soma dos pesos dos componentes efetivamente considerados, respeitando eventuais exclusões decididas pelo tutor. Se essa soma for zero, o backend usa a nota do tutor com seu tratamento de papel.
- A nota individual de um problema é a média das notas finais do aluno nas sessões elegíveis daquele problema. A média individual da turma é a média dessas médias por problema, dando o mesmo peso a cada problema com nota.
- A média geral da sessão reúne as notas válidas dos alunos. A média geral do problema é a média das médias de suas sessões; a média geral da turma é a média das médias dos problemas. Ela não é necessariamente igual à média das médias individuais dos alunos.
- Os cálculos usam duas casas decimais e arredondamento `HALF_UP`, inclusive em etapas intermediárias. Ao explicar um resultado, diferencie nota do tutor, nota com papel, autoavaliação, pares e nota final.
- As contagens dos resumos individuais são de sessões, não de problemas. As contagens com nota final excluem valores nulos e faltas justificadas.
- `obter_media_sessao` exige sessão concluída, chamada realizada e alguma nota elegível. Sem esses requisitos, retorna impedimento em vez de uma média zero.
- Alterações de avaliações, chamada e estado da sessão disparam recálculos. Alterar os padrões da turma não reprocessa todas as notas históricas; não prometa essa atualização em massa.

## Tags e feedbacks

- Consulte `listar_tags` antes de criar ou associar uma tag. A listagem mostra tags ativas do tutor e globais. O nome é normalizado em minúsculas, com espaços excedentes removidos; criar uma tag própria inativa de mesmo nome a reativa. Nomes de tags globais ou próprias já ativas não podem ser duplicados.
- Tags globais não podem ser inativadas pelo tutor. Inativar uma tag própria não é o mesmo que remover sua associação de uma participação.
- Para associar uma tag, use o `participacaoId` da chamada. A tag deve estar ativa e ser global ou do tutor; o aluno deve estar presente. A mesma associação não pode ser duplicada. Para remover, a associação precisa existir.
- O feedback individual pertence ao aluno em uma sessão, exige participação existente e texto não vazio, e substitui o texto anterior. Consulte o valor atual em `obter_chamada`. Sua visualização pelo aluno exige sessão concluída e inscrição ativa; o texto individual é exibido ao aluno presente.
- O feedback coletivo pertence ao problema, exige texto não vazio de até `3000` caracteres e só pode ser registrado uma vez. Consulte `obter_feedback_coletivo` antes de registrar.
- Para registrar feedback coletivo, o problema deve estar ativo e ter ao menos uma sessão não arquivada; todas as sessões não arquivadas devem estar concluídas. Arquivadas são ignoradas nessa verificação. Não arquive sessões apenas para satisfazer essa condição.

## Consultas, ambiguidades e erros

- `obter_metricas_turma` informa notas, presença, cobertura de avaliação e evolução. Presença é a proporção de presentes nas participações consideradas; cobertura é a proporção dos presentes com nota do tutor. Não confunda as duas medidas. As contagens de sessões excluem arquivadas; o número de alunos corresponde às inscrições ativas.
- O histórico de desempenho pode incluir alunos que saíram da turma quando têm participações concluídas com chamada realizada. Inscrição inativa não significa que suas notas históricas foram apagadas.
- Não deduza que uma lista vazia ou nota nula significa desempenho zero. Verifique filtros, paginação, status da sessão, chamada e existência da participação.
- Peça esclarecimento quando faltarem turma, aluno, sessão, data, modalidade ou escolhas de avaliação que não possam ser identificados com segurança pelas consultas. Não invente níveis, notas, justificativas ou feedbacks atribuídos ao tutor.
- Em erros, informe o impedimento retornado pelo backend e consulte os registros relevantes antes de tentar novamente. Não repita uma escrita com os mesmos dados esperando um resultado diferente, nem altere outros registros para contornar a validação.
- Um pedido que envolve várias ferramentas pode ter etapas já salvas quando uma etapa posterior falha. Relate o que foi concluído e o que ficou pendente; não apresente todo o fluxo como uma única transação.

## Limites conhecidos da proteção no backend

Este manual descreve serviços e fluxos de interface atuais. A abertura normal na data de hoje, o período do problema, as restrições de reagendamento e a exclusividade de andamento por turma ainda não têm validação equivalente completa no service. A reabertura histórica é uma exceção intencional à abertura normal de hoje. O fuso efetivo e a data atual ainda não são expostos por uma ferramenta.

Por isso, para essas situações, a consulta prévia e as regras deste manual são a proteção operacional do MCP. Alterar este manual orienta o agente, mas não modifica validações, permissões ou cálculos do backend.
