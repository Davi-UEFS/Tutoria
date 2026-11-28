**Tutoria — diferenças do PRD e proposta de testes E2E**

Data: 26/11/2026. Atualizado em 27/11/2026. Rascunho para discussão; cenários e escopo ainda não aprovados para implementação.

Base: PRD enviado, leitura do código atual e decisões informadas nesta conversa. Esta comparação é estática; os fluxos não foram validados navegando nesta etapa. Mudanças confirmadas pela equipe prevalecem sobre o PRD. Divergências observadas no código são identificadas separadamente.

Os problemas de notas, histórico individual do tutor e identificação/detalhamento dos relatórios foram corrigidos. Os cenários dos integrantes 3 e 4 não dependem mais dessas correções. Isso não significa que os cenários E2E já foram executados ou aprovados; as demais pendências das seções 3 e 5 continuam registradas.

**1. Diferenças e detalhes que mudam os testes**

| Tema / referência | PRD | Comportamento atual ou decisão da equipe | Consequência nos testes |
| --- | --- | --- | --- |
| Unidade da avaliação — MVP, US04/05 | O MVP menciona avaliação por problema; as histórias também falam em sessão. | Avaliações do tutor, autoavaliação e pares são por sessão. Problema tem média consolidada, sem lançamento de uma avaliação própria. Confirmado pela equipe. | Avaliar na sessão; no problema, conferir a consolidação. |
| Feedback — MVP, US03 | Descreve feedback associado ao problema, por sessão ou consolidado. | Há feedback individual do aluno na sessão e feedback coletivo do problema. Não há feedback geral da sessão. | Testar os dois fluxos existentes. Feedback coletivo do problema é visível aos integrantes; feedback individual é privado. |
| Aluno sem nota — US03 | Considera ausente quem não recebe nota. | Ausente sem justificativa recebe 0. Falta justificada resulta em nota final null. Presente ainda não avaliado pelo tutor também fica com nota null. Confirmado pela equipe e pelo cálculo atual. | Separar os três estados; não inferir ausência a partir de null. |
| Exclusão — US08 | Distingue excluir de arquivar e restringe exclusão com notas. | Para o escopo, excluir significa arquivar/inativar, preservando registros. Retenção de cinco anos é a regra do projeto informada pela equipe. | Conferir saída das listas ativas e preservação dos registros; eliminação física fica fora desta etapa. Ver ressalva na seção 3. |
| Criação da turma — US01 | Prevê configurar turma e problemas simultaneamente. | O formulário cria a turma, seu modelo e pesos; problemas e sessões são cadastrados depois. | Dividir a criação nesses passos reais. |
| Fórmula após notas — US02 | Bloqueia alteração após o primeiro lançamento. | O código atual permite editar pesos da turma. Pesos dos critérios e das fontes tutor/auto/pares são copiados na criação de cada sessão. A turma funciona como padrão para novas sessões. | Propor conferir sessões existentes preservadas e novas sessões com os novos pesos. Esta diferença observada substitui a expectativa de bloqueio da proposta anterior e deve ser revisada pela equipe. |
| Tela única — US03 | Chamada, papéis, tags e avaliação na mesma tela. | O fluxo passa por chamada e avaliação/revisão conforme o modelo da sessão: rubricas ou avaliação direta. | Navegar pelas páginas existentes, conferindo persistência entre elas. |
| Avaliação direta — canetada | Não detalha esse modelo. | O tutor informa a nota diretamente, sem aplicar rubricas ou bônus de papel. Autoavaliação e pares ainda podem compor a nota final, conforme habilitação e decisão individual na revisão. | Testar os dois modelos separadamente e conferir as quatro combinações de aceitação de auto/pares. |
| Horário da chamada — US03/RF23 | Menciona marcação automática e finalização da avaliação. | O horário é atualizado quando a chamada é salva, inclusive em novos salvamentos. | Conferir horário associado ao salvamento; não exigir horário imutável da primeira marcação. |
| Janela e prazo — MVP, US05/08 | Menciona prazos e estados aberta/fechada. | Estados: PLANEJADA, EM_ANDAMENTO, CONCLUIDA e ARQUIVADA. Aluno envia somente EM_ANDAMENTO, com recurso habilitado e presença registrada. Não foi identificado prazo automático separado. | Testar estados e habilitações; não criar cenário de vencimento de prazo inexistente. |
| Submissões faltantes — US05 | Não define valores substitutos. | Ao concluir, autoavaliação não enviada assume 0; ausência de notas recebidas de pares assume 10. Pares considera a média das notas recebidas. | Usar exatamente essas regras, conforme orientação da equipe. |
| Desconsiderar auto/pares — US05 | Não detalha decisão individual do tutor. | A revisão permite desconsiderar cada componente por aluno. Seu peso passa integralmente ao tutor. Desabilitar um recurso na sessão é uma operação diferente: ele sai da média, que usa os pesos dos componentes restantes. | Separar desabilitação por sessão e decisão individual na revisão. |
| Papel na nota — MVP, US03 | Descreve bonificação adicional de forma genérica. | Nas sessões com bônus máximo configurado, soma o bônus avaliado do papel à nota do tutor, limitado a 10. Sessões legadas sem essa configuração usam nota fixa + nota das rubricas × (10 − nota fixa) / 10. Avaliação direta ignora o papel. | Conferir o bônus avaliado e o limite de 10 nas sessões novas; separar o caso legado e não aplicar bônus na canetada. |
| Justificativa do aluno — MVP, US04 | Menciona nota e justificativa. | A justificativa de auto/pares é opcional nos DTOs e na tela. | Não exigir justificativa para enviar; conferir sua persistência quando preenchida. |
| Médias de problema e turma — RF24/MVP | Prevê cálculo e fórmula de fechamento sem detalhar toda a consolidação. | Problema usa média das notas finais válidas das sessões concluídas. Falta justificada/null não entra nessa média; falta sem justificativa entra como 0. A turma usa a média das médias dos problemas com notas. | Preparar problemas com quantidades diferentes de sessões para conferir a consolidação. Sessões arquivadas ficam fora das médias atuais, com registros preservados. |
| Cadastro de aluno — US06 | Conta criada e já autenticada. | Após cadastrar, a interface exibe sucesso e direciona ao login. O cadastro exige upload de foto no R2. | Esperar login após cadastro; caminho completo pendente de serviço externo. |
| Cadastro de tutor — US10 | Administrador cadastra e a conta fica ativa. | A senha é gerada e as credenciais são enviadas por e-mail via Brevo. | Deixar o sucesso do cadastro pendente; restrições de acesso e validações anteriores ao envio podem ser testadas. |
| Convite expirado — US07 | Prevê código inválido ou expirado. | O ingresso verifica existência do código e turma ativa; não foi identificada expiração por data do convite. | Usar código inválido e turma inativa; não inventar expiração temporal. |
| Remoção e reingresso — US07 | Prevê remoção com histórico preservado. | Remoção pelo tutor é expulsão e bloqueia reingresso pelo convite. Saída voluntária é distinta e permite reingresso. O tutor pode consultar o histórico preservado; relatórios incluem quem saiu e possui participação no escopo exportado. | Separar os dois casos e conferir a matrícula destacada em vermelho no relatório, sem criar registros anteriores ao ingresso ou posteriores à saída. |
| Relatórios — US09 | Exportação por sessão, problema ou turma. | Interface e endpoints oferecem problema ou turma, em PDF e Excel; não há exportação exclusiva de uma sessão. O problema é identificado mesmo sem incluir presença. Notas desconsideradas e médias históricas que as contêm recebem amarelo claro e legenda; os valores históricos são preservados. | Cobrir os quatro pares de formato/escopo, a identificação do problema, as opções e as legendas. Conferir que a nota final respeita as exclusões, enquanto as médias históricas de auto/pares preservam as notas enviadas. |
| Retificação de autoavaliação — MVP | Tutor altera nota com justificativa e rastreabilidade. | Existe endpoint de retificação após conclusão, mas não foi identificado fluxo de retificação no frontend. A revisão da interface considera/desconsidera componentes; não retifica a nota enviada. | Deixar o E2E de retificação pendente de interface; não substituí-lo por um teste exclusivamente de API. |

**2. Cálculo adotado para os cenários**

Referência: `CalculoNotaService`. Valores esperados serão definidos no teste a partir das regras abaixo, sem usar a resposta calculada pela API como seu próprio resultado esperado. Arredondamento final: duas casas, HALF_UP.

Base dos exemplos: aluno presente, avaliado pelo tutor, sem papel; tutor = 10, auto = 8, média recebida dos pares = 6; pesos 50/25/25.

| Situação independente | Nota final esperada |
| --- | --- |
| Auto e pares habilitados e enviados | 8,50 |
| Só auto habilitada | 9,33 |
| Só pares habilitados | 8,67 |
| Auto e pares desabilitados | 10,00 |
| Concluída, auto não enviada e pares = 6 | 6,50 |
| Concluída, auto = 8 e nenhuma nota recebida de pares | 9,50 |
| Concluída, auto não enviada e nenhuma nota recebida de pares | 7,50 |
| Tutor desconsidera só auto: peso do tutor passa a 75 | 9,00 |
| Tutor desconsidera só pares: peso do tutor passa a 75 | 9,50 |
| Tutor desconsidera ambos: peso do tutor passa a 100 | 10,00 |
| Ausente sem justificativa | 0,00 |
| Falta justificada | null; não entra na média de notas |
| Presente e tutor ainda não avaliou | null; revisão da interface impede concluir com presente sem nota |

Antes da conclusão, auto/pares sem registro permanecem null e não entram na ponderação enquanto ausentes. Os valores substitutos 0 e 10 são aplicados na conclusão. Se a soma dos pesos dos componentes considerados for zero, o cálculo retorna a nota do tutor com o papel aplicado.

Exemplos adicionais: rubricas = 5 e bônus avaliado do papel = 0,75 produzem nota do tutor com papel = 5,75; rubricas = 9,50 e bônus = 0,75 produzem 10,00. Na avaliação direta, nota digitada = 5 mantém a nota do tutor em 5, mesmo com papel atribuído. No caso legado sem bônus máximo configurado, rubricas = 5 e nota fixa = 2 produzem 6. Um problema com sessões 10 e 10 e outro com uma sessão 4 produzem média da turma 7,00: média entre 10 e 4.

**3. Divergências observadas que não serão tratadas como mudanças aprovadas**

| Ponto | Evidência atual | Encaminhamento no planejamento |
| --- | --- | --- |
| Relatório sem dados | Frontend espera HTTP 204 para mostrar “Relatório vazio”. Backend gera PDF/Excel com cabeçalhos mesmo sem dados e o controller responde 200. | Pendente de decisão: manter bloqueio do PRD ou aceitar relatório com estrutura vazia. Não definir sucesso com base apenas no comportamento observado. |
| Eliminação física antes de cinco anos | Existem endpoints de hard delete para problemas e usuários; os respectivos services não validam prazo de retenção. | Registrar diferença em relação à regra informada pela equipe. Nenhum teste destrutivo ou alteração desses endpoints está autorizado nesta etapa. |

**4. Proposta revisada e divisão entre quatro integrantes**

P0 = prioridade alta; P1 = complementar. Tudo abaixo é proposta, não autorização de implementação. Cada variante de uma linha deverá virar cenário independente. Usuários, turmas e dados pertencem ao próprio cenário. O contexto de cada perfil é isolado.

**Integrante 1 — Acesso, perfil e colegiado**

| ID / história | Prioridade / perfil | Pré-condição | Ações | Resultado esperado |
| --- | --- | --- | --- | --- |
| A01 — US06 | P0 — três perfis | Conta ativa exclusiva | Entrar, recarregar, sair e tentar retornar | Área do perfil e sessão corretas; após sair, acesso protegido exige login. |
| A02 — US06 | P0 — três perfis | Conta ativa/inativa | Tentar senha incorreta, conta inexistente e conta inativa | Acesso negado, mensagem adequada e sessão não criada. |
| A03 — US06/10/11, RNF02 | P0 — três perfis/visitante | Contas e turmas de usuários distintos | Abrir URLs de outro perfil e recursos de outra turma | Sem acesso indevido; nenhuma informação privada nem alteração autorizada apenas pela URL. |
| A04 — US06 | P1 — tutor/aluno | Conta sem foto externa | Alterar nome/e-mail sem enviar foto e entrar novamente | Dados persistem; duplicidade de e-mail é rejeitada. |
| A05 — US11 | P0 — administrador | Disciplina/modelo exclusivos | Cadastrar modelo e tentar salvar campos/rubricas obrigatórios incompletos | Modelo válido persiste e fica disponível; dados incompletos são rejeitados. |
| A06 — US06/10 | P1 — aluno/administrador | Formulários de cadastro | Tentar campos vazios, senhas divergentes, ausência de foto/termos no cadastro de aluno | Validações locais bloqueiam envio. Fluxos que efetivamente enviam e-mail ou arquivo estão pendentes. |

**Integrante 2 — Turmas, problemas e sessões**

| ID / história | Prioridade / perfil | Pré-condição | Ações | Resultado esperado |
| --- | --- | --- | --- | --- |
| B01 — US01 | P0 — tutor | Modelo estrutural disponível | Criar turma com calendário, rubricas, pesos e habilitações | Configurações persistem; código único e link são gerados; nenhum problema é presumido criado. |
| B02 — US01/02 | P1 — tutor | Formulário de turma | Informar datas invertidas, obrigatórios ausentes ou soma de pesos inválida | Salvamento bloqueado com orientação. Fontes tutor/auto/pares somam 100%; pesos dos critérios admitem 0% ou 100%, conforme código atual. |
| B03 — US02 adaptada | P0 — tutor | Sessão criada com pesos conhecidos; turma já avaliada em uma variante | Editar pesos/rubricas da turma e criar nova sessão | Alteração não modifica os pesos copiados nas sessões existentes; nova sessão usa os novos pesos. Segmentos estruturais são preservados. |
| B04 — US08 | P0 — tutor | Turma própria ativa | Criar e editar problema; tentar datas inválidas | Dados persistem; período inválido é rejeitado. |
| B05 — US08 | P0 — tutor | Problema próprio | Criar/editar sessão; repetir data; tentar duas em andamento no mesmo problema | Dados/estado persistem; data duplicada e simultaneidade indevida são bloqueadas. |
| B06 — US08 adaptada | P0 — tutor | Turma/problema/sessão com e sem registros | Arquivar cada tipo em cenários separados | Item sai da lista ativa; registros continuam preservados. Arquivar problema arquiva suas sessões; sessão arquivada fica fora das médias ativas. |

**Integrante 3 — Chamada, avaliação e cálculo**

| ID / história | Prioridade / perfil | Pré-condição | Ações | Resultado esperado |
| --- | --- | --- | --- | --- |
| C01 — US03 | P0 — tutor | Sessão em andamento com alunos exclusivos | Marcar presença, falta, falta justificada e papéis; salvar/recarregar | Chamada, papéis e horário persistem; falta comum = 0 e justificada = null na nota final. |
| C02 — US03 | P1 — tutor | Alunos presentes/ausentes e um já avaliado | Tentar papel duplicado, papel em ausente e marcar avaliado como ausente | Interface impede a operação ou mostra rejeição da API, sem persistir estado inválido. |
| C03 — US03 | P0 — tutor | Sessão por rubricas; chamada feita; aluno presente | Selecionar todas as rubricas e avaliar o papel quando houver bônus; aguardar salvamento e recarregar | Nota correta, rubricas e bônus do papel persistidos; enquanto incompleta, não tratar o aluno como ausente. |
| C04 — US03 | P1 — tutor/aluno | Sessão e participação próprias | Adicionar tags/observação e feedback individual; concluir; aluno consulta | Registros persistem; feedback individual disponível ao aluno após conclusão, sem criar feedback geral de sessão. |
| C05 — US03/05 | P0 — tutor | Presente sem avaliação e depois todos avaliados | Abrir revisão, tentar concluir, completar avaliações e concluir | Revisão bloqueia presente sem nota; após completar, sessão fica concluída e notas persistem. |
| C06 — US05 adaptada | P0 — tutor | Rubricas e auto/pares conhecidos | Desmarcar componentes na revisão e concluir, em variantes separadas | Peso integral do componente desconsiderado passa ao tutor; resultado conforme seção 2. |
| C07 — US05 | P0 — tutor/aluno | Notas fixas; combinações de habilitação/submissão | Concluir pela interface e consultar resultado | Todas as combinações da seção 2, inclusive falta de envio, papel e arredondamento, seguem o cálculo atual. |
| C08 — avaliação direta | P0 — tutor | Sessão direta em andamento; chamada feita; aluno presente | Informar nota de 0 a 10; salvar/recarregar; revisar auto/pares e concluir | Nota digitada persiste sem rubricas ou bônus de papel; a nota final respeita a decisão individual sobre auto/pares e coincide com o histórico e o relatório. |

**Integrante 4 — Aluno, ingresso, histórico e relatórios**

| ID / história | Prioridade / perfil | Pré-condição | Ações | Resultado esperado |
| --- | --- | --- | --- | --- |
| D01 — US07 | P0 — aluno | Convite próprio; variantes inválido, inativo e já inscrito | Entrar por código/link; repetir ingresso | Vínculo único na turma válida; erro nas demais variantes. Sem teste de expiração temporal inexistente. |
| D02 — US04 | P0 — aluno | Presente; sessão em andamento; recurso habilitado | Enviar e editar auto/pares pela interface, em casos separados | Nota e justificativa opcional persistem; alterações atualizam a avaliação. Próprio aluno não aparece como colega. |
| D03 — US04/05 | P0 — tutor/aluno | Sessão planejada/concluída, recurso desabilitado, ausência ou aluno externo | Tentar abrir/enviar; fechar sessão com formulário já aberto em outro contexto | Submissão bloqueada e nenhum dado novo persistido, inclusive após fechamento ocorrido em paralelo. |
| D04 — RNF02/03 | P0 — dois alunos/dois tutores | Notas e feedbacks individuais diferentes | Consultar próprios resultados; tentar URLs/IDs alheios | Só dados autorizados aparecem; identidade do solicitante limita o acesso também na API usada pela página. |
| D05 — US07, RF24/35–38 | P0 — aluno/tutor | Sessões concluídas conhecidas, faltas, ingresso posterior e problemas com quantidades diferentes de sessões | Consultar histórico e médias; editar nota e voltar; trocar de aluno; recarregar/entrar novamente | Tela usa notas finais e médias consolidadas por problema, iguais às do relatório; tutor/papel ficam nos detalhes. Falta 0 entra na média, justificada/null não; sessões sem participação anterior não reduzem a média. A edição atualiza o histórico sem misturar alunos. |
| D06 — US07 | P0 — tutor/aluno | Aluno inscrito com histórico | Expulsar e tentar acessar/reingressar; em outro caso, sair voluntariamente e reingressar | Expulso perde acesso e não reingressa; saída voluntária permite retorno. Histórico e notas anteriores permanecem disponíveis ao tutor, com matrícula em vermelho no relatório. |
| D07 — MVP, feedback coletivo atual | P1 — tutor/aluno | Problema com sessões pendentes e depois concluídas | Tentar feedback coletivo antes/depois da conclusão e um novo registro | Antes: bloqueio; depois: texto visível aos integrantes; segundo registro indisponível ou rejeitado. Sem avaliação própria do problema. |
| D08 — US09 adaptada | P1 — tutor | Sessões concluídas com valores conhecidos | Exportar turma/problema em PDF/Excel | Download real no formato correto, com identificação, notas e opções solicitadas; amostra do conteúdo confere com os dados preparados. |

Responsáveis podem revisar casos uns dos outros; a execução não depende de outro integrante executar um teste primeiro. Fluxos centrais devem incluir viewport móvel; não é necessário duplicar toda a suíte em todas as resoluções.

**5. Pendentes de serviços externos**

Pendente é um estado do planejamento: nenhum teste ou `skip` será criado antes da aprovação.

| Caso | História / perfil | Dependência | Escopo pendente |
| --- | --- | --- | --- |
| Cadastro completo de aluno | US06 — visitante | Cloudflare R2 | Dados e foto válidos → conta criada; sucesso direciona ao login. |
| Troca/upload de foto | US06 — tutor/aluno | Cloudflare R2 | Nova imagem salva e usada no perfil/carômetro. |
| Carômetro com fotos reais | US03 — tutor | Cloudflare R2 | Upload e carregamento das imagens reais. Chamada com usuários sem foto pode ser testada normalmente. |
| Cadastro completo de tutor | US10 — administrador | Brevo | Criação, envio de credenciais e login com a senha recebida. |
| Recuperação/redefinição de senha | US06 — tutor/aluno | Brevo | Solicitação, recebimento de código, redefinição e login; código incorreto/expirado e limite de tentativas. |

Perfil sem upload, formulários inválidos que bloqueiam antes de qualquer chamada externa e usuários preparados por test-support continuam candidatos à suíte inicial. Não serão configurados serviços simulados nesta etapa.

**6. Preparação reutilizável — proposta, sem implementação**

- Manter banco/perfil e2e exclusivos; cada cenário prepara seus usuários e recursos. Não substituir endpoints por SQL ou DataInitializer nesta revisão.
- Criar funções de preparação por API para usuário, turma, inscrição, chamada, rubricas, auto e pares, com valores explícitos. Para testar o envio/avaliação em si, fazer a ação pela interface.
- Tutor e aluno já têm helper. Administrador exclusivo por cenário ainda precisa de uma forma de criação; candidato: `POST /api/test-support/admin`.
- Corrigir, se aprovado, a ordem de matrícula/e-mail no `UsuarioTestDTO` retornado pelo helper. Isso não altera os valores já persistidos no banco.
- O helper `turma2problemas2sessoes` cria dois problemas com duas sessões cada. `popular-turma` cria dez alunos, mas não devolve suas credenciais; para logar como um aluno específico, criá-lo separadamente e inscrevê-lo pelo endpoint normal.
- `avaliar-sessao` usa notas aleatórias, conclui a sessão e deixa até dois alunos sem auto/pares enviados. Para cálculos exatos, preferir preparação com valores fixos usando os endpoints normais já existentes; novos endpoints de auto/pares não são necessários de início.
- Testes de relatórios e histórico podem preparar avaliações por API. Os de avaliação, revisão e envio do aluno percorrem os componentes reais.

**Fontes no repositório**

- Avaliações, defaults, papel e médias: [CalculoNotaService](../backend/src/main/java/com/Wonderwall/tutoria/service/CalculoNotaService.java).
- Configuração e pesos por sessão: [TurmaService](../backend/src/main/java/com/Wonderwall/tutoria/service/TurmaService.java), [SessaoService](../backend/src/main/java/com/Wonderwall/tutoria/service/SessaoService.java), [CriarTurmaPage](../frontend/src/feature/turmas/pages/CriarTurmaPage.tsx).
- Condução e revisão: [ChamadaService](../backend/src/main/java/com/Wonderwall/tutoria/service/ChamadaService.java), [RevisaoNotasSessaoPage](../frontend/src/feature/avaliacao/pages/RevisaoNotasSessaoPage.tsx), [AvaliacaoParService](../backend/src/main/java/com/Wonderwall/tutoria/service/AvaliacaoParService.java).
- Feedbacks: [FeedbackIndividualService](../backend/src/main/java/com/Wonderwall/tutoria/service/FeedbackIndividualService.java), [FeedbackColetivoService](../backend/src/main/java/com/Wonderwall/tutoria/service/FeedbackColetivoService.java).
- Inscrições e relatórios: [InscricaoService](../backend/src/main/java/com/Wonderwall/tutoria/service/InscricaoService.java), [RelatorioService](../backend/src/main/java/com/Wonderwall/tutoria/service/RelatorioService.java), [RelatorioController](../backend/src/main/java/com/Wonderwall/tutoria/controller/RelatorioController.java), [relatorioService do frontend](../frontend/src/shared/services/relatorioService.ts).
- Histórico individual do tutor: [TurmaAlunosPage](../frontend/src/feature/turmas/pages/TurmaAlunosPage.tsx), [HistoricoAluno](../frontend/src/feature/turmas/components/HistoricoAluno.tsx), [HistoricoDesempenhoService](../backend/src/main/java/com/Wonderwall/tutoria/service/HistoricoDesempenhoService.java).
- Serviços externos e cadastro: [AlunoController](../backend/src/main/java/com/Wonderwall/tutoria/controller/AlunoController.java), [AlunoService](../backend/src/main/java/com/Wonderwall/tutoria/service/AlunoService.java), [TutorService](../backend/src/main/java/com/Wonderwall/tutoria/service/TutorService.java), [cadastroAlunoPage](../frontend/src/feature/alunos/pages/cadastroAlunoPage.tsx).
- Retenção e exclusão física: [ProblemaController](../backend/src/main/java/com/Wonderwall/tutoria/controller/ProblemaController.java), [ProblemaService](../backend/src/main/java/com/Wonderwall/tutoria/service/ProblemaService.java), [UsuarioService](../backend/src/main/java/com/Wonderwall/tutoria/service/UsuarioService.java).
- Helpers: [TestSupportController](../backend/src/main/java/com/Wonderwall/tutoria/controller/TestSupportController.java), [TestSupportService](../backend/src/main/java/com/Wonderwall/tutoria/service/TestSupportService.java).
