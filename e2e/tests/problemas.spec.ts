import { expect, test } from '@playwright/test';

import { realizarLogin } from '../support/autenticacao.js';
import { prepararTurma } from '../support/turmas.js';

import {
  adicionarDias,
  gerarDadosProblema,
  criarProblema,
  abrirPaginaProblemas,
  abrirFormularioProblema,
  preencherFormularioProblema,
  enviarFormularioProblema,
  abrirFormularioEdicaoProblema,
  enviarFormularioEdicaoProblema,
  buscarProblema,
  listarProblemas,
} from '../support/problemas.js';

import {
  criarSessao,
  buscarSessao,
  concluirSessao,
} from '../support/sessoes.js';

test.describe('B04 - Criação e edição de problemas', () => {
  test.setTimeout(60_000);

  test('tutor cria problema com período válido', async ({
                                                          page,
                                                          request,
                                                        }) => {
    // Arrange: prepara tutor, modelo e turma.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dados = gerarDadosProblema(
        'B04',
        turma.dataInicioPeriodo
    );

    // Confirma que a turma ainda não possui problemas.
    const problemasIniciais = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemasIniciais).toHaveLength(0);

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    await expect(
        page.getByText('Nenhum problema cadastrado', {
          exact: true,
        })
    ).toBeVisible();

    // Act: cria o problema pela interface.
    const modal = await abrirFormularioProblema(page);

    await preencherFormularioProblema(modal, dados);

    const resposta = await enviarFormularioProblema(
        page,
        modal,
        turma.id
    );

    // Assert: verifica o resultado da criação.
    expect(resposta.status()).toBe(201);

    const problemaCriado = await resposta.json();

    expect(problemaCriado.id).toBeTruthy();

    expect(problemaCriado).toMatchObject({
      ...dados,
      ativo: true,
    });

    await expect(modal).not.toBeVisible();

    await expect(
        page.getByText(dados.titulo, {
          exact: true,
        })
    ).toBeVisible();

    // Verifica a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(dados.titulo, {
          exact: true,
        })
    ).toBeVisible();

    // Consulta o problema diretamente pela API.
    const problemaPersistido = await buscarProblema(
        request,
        tutor.token,
        problemaCriado.id
    );

    expect(problemaPersistido).toMatchObject({
      id: problemaCriado.id,
      ...dados,
      ativo: true,
    });

    // Confirma que existe exatamente um problema na turma.
    const problemasFinais = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemasFinais).toHaveLength(1);

    expect(problemasFinais[0].id).toBe(
        problemaCriado.id
    );
  });

  test('tutor edita problema com período válido', async ({
                                                           page,
                                                           request,
                                                         }) => {
    // Arrange: prepara a turma e o problema original.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosOriginais = gerarDadosProblema(
        'B04 original',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosOriginais
    );

    const novosDados = gerarDadosProblema(
        'B04 editado',
        turma.dataInicioPeriodo,
        8,
        20
    );

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    // Act: abre o modal de edição.
    const modal = await abrirFormularioEdicaoProblema(
        page,
        problema.titulo
    );

    // Verifica se o formulário apresenta os dados originais.
    await expect(
        modal.locator('input[type="name"]')
    ).toHaveValue(dadosOriginais.titulo);

    await expect(
        modal.locator('input[type="date"]').nth(0)
    ).toHaveValue(dadosOriginais.dataInicio);

    await expect(
        modal.locator('input[type="date"]').nth(1)
    ).toHaveValue(dadosOriginais.dataFim);

    // Altera os dados pela interface.
    await preencherFormularioProblema(
        modal,
        novosDados
    );

    const resposta = await enviarFormularioEdicaoProblema(
        page,
        modal,
        problema.id
    );

    // Assert: verifica a resposta da atualização.
    expect(resposta.status()).toBe(200);

    const problemaAtualizado = await resposta.json();

    expect(problemaAtualizado).toMatchObject({
      id: problema.id,
      ...novosDados,
      ativo: true,
    });

    await expect(modal).not.toBeVisible();

    // Verifica se o novo título aparece na interface.
    await expect(
        page.getByText(novosDados.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(dadosOriginais.titulo, {
          exact: true,
        })
    ).not.toBeVisible();

    // Verifica a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(novosDados.titulo, {
          exact: true,
        })
    ).toBeVisible();

    // Confirma os dados persistidos pela API.
    const problemaPersistido = await buscarProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(problemaPersistido).toMatchObject({
      id: problema.id,
      ...novosDados,
      ativo: true,
    });

    // Confirma que a edição não criou outro problema.
    const problemasFinais = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemasFinais).toHaveLength(1);

    expect(problemasFinais[0].id).toBe(problema.id);
  });

  test('tutor não consegue criar problema com datas invertidas', async ({
                                                                          page,
                                                                          request,
                                                                        }) => {
    // Arrange: prepara a turma.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosInvalidos = gerarDadosProblema(
        'B04 datas invertidas',
        turma.dataInicioPeriodo,
        15,
        5
    );

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    const modal = await abrirFormularioProblema(page);

    // Act: tenta cadastrar com datas invertidas.
    await preencherFormularioProblema(
        modal,
        dadosInvalidos
    );

    await modal.getByRole('button', {
      name: 'Salvar',
      exact: true,
    }).click();

    // Assert: verifica a mensagem de erro.
    await expect(
        modal.getByText(
            'A data de início não pode ser maior que a data de fim.',
            { exact: true }
        )
    ).toBeVisible();

    // O formulário deve permanecer aberto.
    await expect(modal).toBeVisible();

    // Confirma que nenhum problema foi cadastrado.
    const problemas = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemas).toHaveLength(0);

    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText('Nenhum problema cadastrado', {
          exact: true,
        })
    ).toBeVisible();
  });

  test('tutor não consegue editar problema com datas invertidas', async ({
                                                                           page,
                                                                           request,
                                                                         }) => {
    // Arrange: prepara um problema válido.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosOriginais = gerarDadosProblema(
        'B04 original',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosOriginais
    );

    const dadosInvalidos = gerarDadosProblema(
        'B04 edição inválida',
        turma.dataInicioPeriodo,
        20,
        10
    );

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    const modal = await abrirFormularioEdicaoProblema(
        page,
        problema.titulo
    );

    // Act: tenta alterar para um período inválido.
    await preencherFormularioProblema(
        modal,
        dadosInvalidos
    );

    await modal.getByRole('button', {
      name: 'Salvar Alterações',
      exact: true,
    }).click();

    // Assert: verifica a rejeição.
    await expect(
        modal.getByText(
            'A data de início não pode ser maior que a data de fim.',
            { exact: true }
        )
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Confirma que os dados originais foram preservados.
    const problemaPersistido = await buscarProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(problemaPersistido).toMatchObject({
      id: problema.id,
      ...dadosOriginais,
      ativo: true,
    });

    const problemas = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemas).toHaveLength(1);

    // Verifica a interface após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(dadosOriginais.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(dadosInvalidos.titulo, {
          exact: true,
        })
    ).not.toBeVisible();

    // Reabre o formulário e verifica as datas preservadas.
    const modalReaberto = await abrirFormularioEdicaoProblema(
        page,
        problema.titulo
    );

    await expect(
        modalReaberto.locator('input[type="date"]').nth(0)
    ).toHaveValue(dadosOriginais.dataInicio);

    await expect(
        modalReaberto.locator('input[type="date"]').nth(1)
    ).toHaveValue(dadosOriginais.dataFim);
  });

  test('tutor não consegue criar problema com período sobreposto', async ({
                                                                            page,
                                                                            request,
                                                                          }) => {
    // Arrange: prepara a turma e um problema existente.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosOriginais = gerarDadosProblema(
        'B04 existente',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problemaExistente = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosOriginais
    );

    const dadosSobrepostos = gerarDadosProblema(
        'B04 sobreposição',
        turma.dataInicioPeriodo,
        10,
        20
    );

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    const modal = await abrirFormularioProblema(page);

    // Act: tenta criar um problema sobreposto.
    await preencherFormularioProblema(
        modal,
        dadosSobrepostos
    );

    const resposta = await enviarFormularioProblema(
        page,
        modal,
        turma.id
    );

    // Assert: verifica a rejeição pelo backend.
    expect(resposta.status()).toBe(409);

    const erro = await resposta.json();

    const mensagemEsperada =
        'As datas do problema se sobrepõem às de outro problema da turma';

    expect(erro.erro).toBe(mensagemEsperada);

    await expect(
        modal.getByText(mensagemEsperada, {
          exact: true,
        })
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Confirma que somente o problema original existe.
    const problemas = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemas).toHaveLength(1);

    expect(problemas[0]).toMatchObject({
      id: problemaExistente.id,
      ...dadosOriginais,
      ativo: true,
    });

    // Verifica a interface após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(dadosOriginais.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(dadosSobrepostos.titulo, {
          exact: true,
        })
    ).not.toBeVisible();
  });

  test('tutor não consegue editar problema com período sobreposto', async ({
                                                                             page,
                                                                             request,
                                                                           }) => {
    // Arrange: prepara dois problemas sem sobreposição.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosA = gerarDadosProblema(
        'B04 problema A',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const dadosB = gerarDadosProblema(
        'B04 problema B',
        turma.dataInicioPeriodo,
        20,
        30
    );

    const problemaA = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosA
    );

    const problemaB = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosB
    );

    const dadosSobrepostos = gerarDadosProblema(
        'B04 edição sobreposta',
        turma.dataInicioPeriodo,
        10,
        25
    );

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    // Act: abre especificamente o problema B.
    const modal = await abrirFormularioEdicaoProblema(
        page,
        problemaB.titulo
    );

    // Confirma que selecionamos o problema correto.
    await expect(
        modal.locator('input[type="name"]')
    ).toHaveValue(dadosB.titulo);

    await preencherFormularioProblema(
        modal,
        dadosSobrepostos
    );

    const resposta = await enviarFormularioEdicaoProblema(
        page,
        modal,
        problemaB.id
    );

    // Assert: verifica a rejeição pelo backend.
    expect(resposta.status()).toBe(409);

    const erro = await resposta.json();

    const mensagemEsperada =
        'As datas do problema se sobrepõem às de outro problema da turma';

    expect(erro.erro).toBe(mensagemEsperada);

    await expect(
        modal.getByText(mensagemEsperada, {
          exact: true,
        })
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Verifica se os dois problemas foram preservados.
    const problemaAPersistido = await buscarProblema(
        request,
        tutor.token,
        problemaA.id
    );

    const problemaBPersistido = await buscarProblema(
        request,
        tutor.token,
        problemaB.id
    );

    expect(problemaAPersistido).toMatchObject({
      id: problemaA.id,
      ...dadosA,
      ativo: true,
    });

    expect(problemaBPersistido).toMatchObject({
      id: problemaB.id,
      ...dadosB,
      ativo: true,
    });

    const problemas = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemas).toHaveLength(2);

    // Verifica a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(dadosA.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(dadosB.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(dadosSobrepostos.titulo, {
          exact: true,
        })
    ).not.toBeVisible();

    // Confirma as datas originais no formulário.
    const modalReaberto = await abrirFormularioEdicaoProblema(
        page,
        problemaB.titulo
    );

    await expect(
        modalReaberto.locator('input[type="date"]').nth(0)
    ).toHaveValue(dadosB.dataInicio);

    await expect(
        modalReaberto.locator('input[type="date"]').nth(1)
    ).toHaveValue(dadosB.dataFim);
  });

  test('tutor não consegue alterar período que exclui sessão concluída', async ({
                                                                                  page,
                                                                                  request,
                                                                                }) => {
    // Arrange: prepara a turma e o problema.
    const { tutor, turma } = await prepararTurma(
        request,
        'B04'
    );

    const dadosOriginais = gerarDadosProblema(
        'B04 problema com sessão',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosOriginais
    );

    // Cria uma sessão dentro do período original.
    const dataSessao = adicionarDias(
        turma.dataInicioPeriodo,
        8
    );

    const sessao = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: dataSessao,
          status: 'PLANEJADA',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    expect(sessao.status).toBe('PLANEJADA');

    // Conclui a sessão pela API.
    const sessaoConcluida = await concluirSessao(
        request,
        tutor.token,
        sessao
    );

    // Confirma que a conclusão foi persistida.
    const sessaoAntes = await buscarSessao(
        request,
        tutor.token,
        sessaoConcluida.id
    );

    expect(sessaoAntes).toMatchObject({
      id: sessao.id,
      problemaId: problema.id,
      dataPlanejada: dataSessao,
      status: 'CONCLUIDA',
    });

    // Novo período que exclui a sessão concluída.
    const dadosInvalidos = {
      ...dadosOriginais,
      dataInicio: adicionarDias(
          turma.dataInicioPeriodo,
          10
      ),
    };

    await realizarLogin(page, tutor);

    await abrirPaginaProblemas(page, turma.id);

    const modal = await abrirFormularioEdicaoProblema(
        page,
        problema.titulo
    );

    // Act: tenta alterar o período pela interface.
    await preencherFormularioProblema(
        modal,
        dadosInvalidos
    );

    const resposta = await enviarFormularioEdicaoProblema(
        page,
        modal,
        problema.id
    );

    // Assert: verifica a rejeição pelo backend.
    expect(resposta.status()).toBe(409);

    const erro = await resposta.json();

    const mensagemEsperada =
        'Não é possível alterar o período do problema de forma que exclua uma sessão concluída';

    expect(erro.erro).toBe(mensagemEsperada);

    await expect(
        modal.getByText(mensagemEsperada, {
          exact: true,
        })
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Confirma que o problema não foi alterado.
    const problemaPersistido = await buscarProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(problemaPersistido).toMatchObject({
      id: problema.id,
      ...dadosOriginais,
      ativo: true,
    });

    // Confirma que a sessão também foi preservada.
    const sessaoDepois = await buscarSessao(
        request,
        tutor.token,
        sessao.id
    );

    expect(sessaoDepois).toEqual(sessaoAntes);

    const problemas = await listarProblemas(
        request,
        tutor.token,
        turma.id
    );

    expect(problemas).toHaveLength(1);

    // Verifica a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(problema.titulo, {
          exact: true,
        })
    ).toBeVisible();

    const modalReaberto = await abrirFormularioEdicaoProblema(
        page,
        problema.titulo
    );

    await expect(
        modalReaberto.locator('input[type="date"]').nth(0)
    ).toHaveValue(dadosOriginais.dataInicio);

    await expect(
        modalReaberto.locator('input[type="date"]').nth(1)
    ).toHaveValue(dadosOriginais.dataFim);
  });
});

