import { expect, test } from '@playwright/test';

import { realizarLogin } from '../support/autenticacao.js';

import { prepararTurma } from '../support/turmas.js';

import { API_URL } from '../support/ambiente.js';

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

  test('tutor não consegue criar sessão com data duplicada', async ({
                                                                      page,
                                                                      request,
                                                                    }) => {
    // Arrange
    const { tutor, turma } = await prepararTurma(
        request,
        'B05 criação duplicada'
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        gerarDadosProblema(
            'B05',
            turma.dataInicioPeriodo,
            5,
            15
        )
    );

    const dataPlanejada = adicionarDias(
        turma.dataInicioPeriodo,
        8
    );

    const sessaoOriginal = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada,
          status: 'PLANEJADA',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    await realizarLogin(page, tutor);
    await abrirPaginaSessoes(page, turma.id);

    // Act
    const modal = await abrirFormularioSessao(page);

    await preencherFormularioSessao(page, modal, {
      tituloProblema: problema.titulo,
      dataPlanejada,
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS',
    });

    const resposta = await enviarFormularioSessao(
        page,
        modal
    );

    // Assert
    expect(resposta.status()).toBe(409);

    await expect(
        modal.getByText(
            'Já existe uma sessão desta turma nesta data',
            { exact: true }
        )
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Garante que nenhuma sessão adicional foi criada.
    const sessoes = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoes).toHaveLength(1);

    expect(
        await buscarSessao(
            request,
            tutor.token,
            sessaoOriginal.id
        )
    ).toEqual(sessaoOriginal);

    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    const card = localizarCardSessaoPlanejada(
        page,
        'Sessão 01'
    );

    await expect(card).toBeVisible();

    await verificarDataCardSessao(
        card,
        dataPlanejada
    );

    await expect(
        page.getByText('Sessão 02', { exact: true })
    ).toHaveCount(0);
  });

  test('tutor não consegue editar sessão para data ocupada', async ({
                                                                      page,
                                                                      request,
                                                                    }) => {
    // Arrange
    const { tutor, turma } = await prepararTurma(
        request,
        'B05 edição duplicada'
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        gerarDadosProblema(
            'B05',
            turma.dataInicioPeriodo,
            5,
            15
        )
    );

    const dataPrimeira = adicionarDias(
        turma.dataInicioPeriodo,
        8
    );

    const dataSegunda = adicionarDias(
        turma.dataInicioPeriodo,
        12
    );

    const configuracao = {
      problema: problema.id,
      status: 'PLANEJADA' as const,
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS' as const,
    };

    const primeiraSessao = await criarSessao(
        request,
        tutor.token,
        {
          ...configuracao,
          dataPlanejada: dataPrimeira,
        }
    );

    const segundaSessao = await criarSessao(
        request,
        tutor.token,
        {
          ...configuracao,
          dataPlanejada: dataSegunda,
        }
    );

    await realizarLogin(page, tutor);
    await abrirPaginaSessoes(page, turma.id);

    const primeiroCard = localizarCardSessaoPlanejada(
        page,
        'Sessão 01'
    );

    const segundoCard = localizarCardSessaoPlanejada(
        page,
        'Sessão 02'
    );

    await verificarDataCardSessao(
        primeiroCard,
        dataPrimeira
    );

    await verificarDataCardSessao(
        segundoCard,
        dataSegunda
    );

    // Act
    const modal = await abrirFormularioEdicaoSessao(
        page,
        'Sessão 02'
    );

    await expect(
        modal.locator('input[type="date"]')
    ).toHaveValue(dataSegunda);

    await preencherFormularioSessao(page, modal, {
      tituloProblema: problema.titulo,
      dataPlanejada: dataPrimeira,
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS',
    });

    const resposta = await enviarFormularioSessao(
        page,
        modal,
        'PUT'
    );

    // Assert
    expect(resposta.status()).toBe(409);

    await expect(
        modal.getByText(
            'Já existe outra sessão desta turma nesta data',
            { exact: true }
        )
    ).toBeVisible();

    await expect(modal).toBeVisible();

    // Garante que as duas sessões permanecem intactas.
    expect(
        await buscarSessao(
            request,
            tutor.token,
            primeiraSessao.id
        )
    ).toEqual(primeiraSessao);

    expect(
        await buscarSessao(
            request,
            tutor.token,
            segundaSessao.id
        )
    ).toEqual(segundaSessao);

    const sessoes = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoes).toHaveLength(2);

    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await verificarDataCardSessao(
        primeiroCard,
        dataPrimeira
    );

    await verificarDataCardSessao(
        segundoCard,
        dataSegunda
    );
  });

  test('tutor não consegue manter duas sessões do mesmo problema em andamento', async ({
                                                                                         page,
                                                                                         request,
                                                                                       }) => {
    // Arrange: prepara a turma e o problema.
    const { tutor, turma } = await prepararTurma(
        request,
        'B05 sessões simultâneas'
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        gerarDadosProblema(
            'B05 simultâneas',
            turma.dataInicioPeriodo,
            0,
            15
        )
    );

    const configuracao = {
      problema: problema.id,
      autoavaliacao: true,
      avaliacaoPares: true,
      modeloAvaliacao: 'RUBRICAS' as const,
    };

    // Cria uma sessão que já está em andamento.
    const primeiraSessao = await criarSessao(
        request,
        tutor.token,
        {
          ...configuracao,
          dataPlanejada: adicionarDias(
              turma.dataInicioPeriodo,
              0
          ),
          status: 'EM_ANDAMENTO',
        }
    );

    // Cria outra sessão, ainda planejada.
    const segundaSessao = await criarSessao(
        request,
        tutor.token,
        {
          ...configuracao,
          dataPlanejada: adicionarDias(
              turma.dataInicioPeriodo,
              5
          ),
          status: 'PLANEJADA',
        }
    );

    await realizarLogin(page, tutor);

    await page.goto(
        `/turmas/${turma.id}/sessao-atual`
    );

    // Verifica que a sessão em andamento está disponível.
    await expect(
        page.getByRole('button', {
          name: 'Avaliações',
          exact: true,
        })
    ).toBeVisible();

    // A interface não permite iniciar outra sessão.
    await expect(
        page.getByRole('button', {
          name: 'Criar Sessão Agora',
          exact: true,
        })
    ).toHaveCount(0);

    await expect(
        page.getByRole('button', {
          name: 'Abrir sessão planejada',
          exact: true,
        })
    ).toHaveCount(0);

    await expect(
        page.getByRole('button', {
          name: 'Abrir sessão anterior',
          exact: true,
        })
    ).toHaveCount(0);

    // Act: tenta iniciar a segunda sessão diretamente
    // pela API, contornando a restrição visual.
    const resposta = await request.put(
        `${API_URL}/api/sessoes`,
        {
          headers: {
            Authorization: `Bearer ${tutor.token}`,
          },
          data: {
            sessao: segundaSessao.id,
            ...configuracao,
            dataPlanejada: segundaSessao.dataPlanejada,
            status: 'EM_ANDAMENTO',
          },
        }
    );

    // Assert: o backend também deve impedir a operação.
    expect(resposta.status()).toBe(409);

    expect(await resposta.json()).toMatchObject({
      erro: 'Já há outra sessão deste problema em andamento',
    });

    // Confirma que a primeira sessão permanece intacta.
    expect(
        await buscarSessao(
            request,
            tutor.token,
            primeiraSessao.id
        )
    ).toEqual(primeiraSessao);

    // Confirma que a segunda continua planejada.
    expect(
        await buscarSessao(
            request,
            tutor.token,
            segundaSessao.id
        )
    ).toEqual(segundaSessao);

    const sessoes = await listarSessoesDoProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(sessoes).toHaveLength(2);

    expect(
        sessoes.filter(
            sessao => sessao.status === 'EM_ANDAMENTO'
        )
    ).toHaveLength(1);

    // Confirma o comportamento após recarregar.
    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByRole('button', {
          name: 'Avaliações',
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByRole('button', {
          name: 'Criar Sessão Agora',
          exact: true,
        })
    ).toHaveCount(0);
  });
});