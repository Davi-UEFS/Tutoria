import { expect, test } from '@playwright/test';

import { realizarLogin } from '../support/autenticacao.js';

import { prepararTurma } from '../support/turmas.js';

import {
  adicionarDias,
  gerarDadosProblema,
  criarProblema,
} from '../support/problemas.js';

import {
  criarSessao,
  buscarSessao,
  listarSessoesDoProblema,
  abrirPaginaSessoes,
  abrirFormularioSessao,
  abrirFormularioEdicaoSessao,
  preencherFormularioSessao,
  verificarFormularioSessao,
  enviarFormularioSessao,
  localizarCardSessaoPlanejada,
  verificarDataCardSessao,
  type DadosFormularioSessao,
} from '../support/sessoes.js';

test.describe('B05 - Criação e edição de sessões planejadas', () => {
  test.setTimeout(60_000);

  test('tutor cria sessão planejada com configurações válidas', async ({
                                                                         page,
                                                                         request,
                                                                       }) => {
    // Arrange: prepara a turma e o problema.
    const { tutor, turma } = await prepararTurma(
        request,
        'B05'
    );

    const dadosProblema = gerarDadosProblema(
        'B05',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosProblema
    );

    const dadosSessao: DadosFormularioSessao = {
      tituloProblema: problema.titulo,
      dataPlanejada: adicionarDias(
          turma.dataInicioPeriodo,
          8
      ),
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS',
    };

    // Confirma que o problema ainda não possui sessões.
    const sessoesAntes = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoesAntes).toHaveLength(0);

    await realizarLogin(page, tutor);

    await abrirPaginaSessoes(page, turma.id);

    await expect(
        page.getByText('Nenhuma sessão encontrada', {
          exact: true,
        })
    ).toBeVisible();

    // Act: cria a sessão pela interface.
    const modal = await abrirFormularioSessao(page);

    await preencherFormularioSessao(
        page,
        modal,
        dadosSessao
    );

    const resposta = await enviarFormularioSessao(
        page,
        modal
    );

    // Assert: verifica a resposta do backend.
    expect(resposta.status()).toBe(201);

    const sessaoCriada = await resposta.json();

    expect(sessaoCriada.id).toBeTruthy();

    const dadosEsperados = {
      problemaId: problema.id,
      dataPlanejada: dadosSessao.dataPlanejada,
      status: 'PLANEJADA',
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS',
    };

    expect(sessaoCriada).toMatchObject(
        dadosEsperados
    );

    await expect(modal).not.toBeVisible();

    // Verifica a sessão apresentada na interface.
    const card = localizarCardSessaoPlanejada(
        page,
        'Sessão 01'
    );

    await expect(card).toBeVisible();

    await expect(
        card.getByText(problema.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        card.getByText('Planejada', {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        card.getByText('Avaliação por rubricas', {
          exact: true,
        })
    ).toBeVisible();

    await verificarDataCardSessao(
        card,
        dadosSessao.dataPlanejada
    );

    // Confirma a persistência pela API.
    const sessaoPersistida = await buscarSessao(
        request,
        tutor.token,
        sessaoCriada.id
    );

    expect(sessaoPersistida).toMatchObject({
      id: sessaoCriada.id,
      ...dadosEsperados,
    });

    const sessoesDepois = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoesDepois).toHaveLength(1);

    expect(sessoesDepois[0]).toMatchObject({
      id: sessaoCriada.id,
      ...dadosEsperados,
    });

    // Confirma a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(card).toBeVisible();

    await expect(
        card.getByText(problema.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        card.getByText('Planejada', {
          exact: true,
        })
    ).toBeVisible();

    await verificarDataCardSessao(
        card,
        dadosSessao.dataPlanejada
    );
  });

  test('tutor edita data e configurações de uma sessão planejada', async ({
                                                                            page,
                                                                            request,
                                                                          }) => {
    // Arrange: prepara a turma e o problema.
    const { tutor, turma } = await prepararTurma(
        request,
        'B05 edição'
    );

    const dadosProblema = gerarDadosProblema(
        'B05 edição',
        turma.dataInicioPeriodo,
        5,
        15
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        dadosProblema
    );

    const dadosOriginais: DadosFormularioSessao = {
      tituloProblema: problema.titulo,
      dataPlanejada: adicionarDias(
          turma.dataInicioPeriodo,
          8
      ),
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS',
    };

    // Cria a sessão original pela API.
    const sessao = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: dadosOriginais.dataPlanejada,
          status: 'PLANEJADA',
          autoavaliacao: dadosOriginais.autoavaliacao,
          avaliacaoPares: dadosOriginais.avaliacaoPares,
          modeloAvaliacao: dadosOriginais.modeloAvaliacao,
        }
    );

    const dadosAtualizados: DadosFormularioSessao = {
      ...dadosOriginais,
      dataPlanejada: adicionarDias(
          turma.dataInicioPeriodo,
          12
      ),
      autoavaliacao: false,
      avaliacaoPares: false,
    };

    await realizarLogin(page, tutor);

    await abrirPaginaSessoes(page, turma.id);

    const card = localizarCardSessaoPlanejada(
        page,
        'Sessão 01'
    );

    await expect(card).toBeVisible();

    await verificarDataCardSessao(
        card,
        dadosOriginais.dataPlanejada
    );

    // Abre a edição e verifica os valores originais.
    const modal = await abrirFormularioEdicaoSessao(
        page,
        'Sessão 01'
    );

    await verificarFormularioSessao(
        modal,
        dadosOriginais
    );

    // Act: altera os dados pela interface.
    await preencherFormularioSessao(
        page,
        modal,
        dadosAtualizados
    );

    await verificarFormularioSessao(
        modal,
        dadosAtualizados
    );

    const resposta = await enviarFormularioSessao(
        page,
        modal,
        'PUT'
    );

    // Assert: verifica a atualização.
    expect(resposta.status()).toBe(200);

    const sessaoAtualizada = await resposta.json();

    const dadosEsperados = {
      id: sessao.id,
      problemaId: problema.id,
      dataPlanejada: dadosAtualizados.dataPlanejada,
      status: 'PLANEJADA',
      autoavaliacao: false,
      avaliacaoPares: false,
      modeloAvaliacao: 'RUBRICAS',
    };

    expect(sessaoAtualizada).toMatchObject(
        dadosEsperados
    );

    await expect(modal).not.toBeVisible();

    // Verifica a atualização na interface.
    await expect(card).toBeVisible();

    await expect(
        card.getByText(problema.titulo, {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        card.getByText('Planejada', {
          exact: true,
        })
    ).toBeVisible();

    await verificarDataCardSessao(
        card,
        dadosAtualizados.dataPlanejada
    );

    // Confirma a persistência pela API.
    const sessaoPersistida = await buscarSessao(
        request,
        tutor.token,
        sessao.id
    );

    expect(sessaoPersistida).toMatchObject(
        dadosEsperados
    );

    // Garante que a edição não criou outra sessão.
    const sessoes = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoes).toHaveLength(1);

    expect(sessoes[0]).toMatchObject(
        dadosEsperados
    );

    // Confirma a persistência após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(card).toBeVisible();

    await verificarDataCardSessao(
        card,
        dadosAtualizados.dataPlanejada
    );

    await expect(
        card.getByText(problema.titulo, {
          exact: true,
        })
    ).toBeVisible();

    // Reabre o formulário para verificar os dados salvos.
    const modalReaberto = await abrirFormularioEdicaoSessao(
        page,
        'Sessão 01'
    );

    await verificarFormularioSessao(
        modalReaberto,
        dadosAtualizados
    );
  });
});