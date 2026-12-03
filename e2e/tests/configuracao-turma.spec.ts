import { expect, test } from '@playwright/test';

import { API_URL } from '../support/ambiente.js';
import { realizarLogin } from '../support/autenticacao.js';

import {
  prepararTurma,
  preencherPesosAvaliacao,
  preencherPesosCriterios,
} from '../support/turmas.js';


import { criarUsuario } from '../support/usuarios.js';
import { inscreverAluno } from '../support/inscricoes.js';

import {
  adicionarDias,
  gerarDadosProblema,
  criarProblema,
} from '../support/problemas.js';

import {
  criarSessao,
  concluirSessao,
  alterarStatusSessao,
} from '../support/sessoes.js';

import {
  registrarChamada,
  avaliarAluno,
  enviarAutoavaliacao,
  enviarAvaliacaoPar,
  liberarAvaliacoes,
  buscarAvaliacaoAluno,
} from '../support/avaliacoes.js';

test.describe('B03 - Alteração da configuração de avaliação', () => {
  test.setTimeout(120_000);

  test('tutor altera pesos e rubricas preservando o modelo estrutural', async ({
                                                                                 page,
                                                                                 request,
                                                                               }) => {
    const { tutor, turma, modelo } = await prepararTurma(
        request,
        'B03 configuração'
    );

    const headers = {
      Authorization: `Bearer ${tutor.token}`,
    };

    const urlConfiguracao =
        `${API_URL}/api/turmas/${turma.id}/configuracao-avaliacao`;

    const respostaOriginal = await request.get(
        urlConfiguracao,
        { headers }
    );

    expect(respostaOriginal.ok()).toBeTruthy();

    const configuracaoOriginal = await respostaOriginal.json();

    // Prepara dois alunos inscritos na turma.
    const aluno = await criarUsuario(request, 'aluno');
    const colega = await criarUsuario(request, 'aluno');

    const inscricaoAluno = await inscreverAluno(
        request, aluno.token, turma.codigoConvite
    );

    const inscricaoColega = await inscreverAluno(
        request, colega.token, turma.codigoConvite
    );

    const alunoId = inscricaoAluno.aluno_id;
    const colegaId = inscricaoColega.aluno_id;

    expect(alunoId).toBeTruthy();
    expect(colegaId).toBeTruthy();

    const criteriosIds = modelo.criterios.map(c => c.id);

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        gerarDadosProblema(
            'B03',
            turma.dataInicioPeriodo,
            5,
            15
        )
    );

// Cria uma sessão com os pesos originais.
    const sessaoAntiga = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: adicionarDias(turma.dataInicioPeriodo, 8),
          status: 'EM_ANDAMENTO',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    async function realizarAvaliacoes(sessaoId: string) {
      await registrarChamada(
          request, tutor.token, sessaoId, [alunoId, colegaId]
      );
      await liberarAvaliacoes(request, tutor.token, sessaoId);

      for (const id of [alunoId, colegaId]) {
        await avaliarAluno(
            request, tutor.token, sessaoId, id, criteriosIds
        );
      }

      await enviarAutoavaliacao(
          request, aluno.token, sessaoId, 8
      );

      await enviarAutoavaliacao(
          request, colega.token, sessaoId, 8
      );

      await enviarAvaliacaoPar(
          request, colega.token, sessaoId, alunoId, 6
      );

      await enviarAvaliacaoPar(
          request, aluno.token, sessaoId, colegaId, 6
      );
    }

    await realizarAvaliacoes(sessaoAntiga.id);

    await concluirSessao(request, tutor.token, sessaoAntiga);

    const avaliacaoAntiga = await buscarAvaliacaoAluno(
        request, tutor.token, sessaoAntiga.id, alunoId
    );

    expect(avaliacaoAntiga.notaTutorSessao).toBe(10);
    expect(avaliacaoAntiga.notaSessaoFinal).toBe(8.5);

    // Cria uma sessão antes da edição, mas ainda sem avaliações.
    const sessaoPlanejadaAntiga = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: adicionarDias(turma.dataInicioPeriodo, 10),
          status: 'PLANEJADA',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    await realizarLogin(page, tutor);

    await page.goto(`/turmas/${turma.id}/editar`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByLabel('Tutor (%)', { exact: true })
    ).toHaveValue('50');

    await expect(
        page.getByLabel('Peso Participação', { exact: true })
    ).toHaveValue('40');

    await preencherPesosAvaliacao(page, '80', '10', '10');

    await preencherPesosCriterios(page, '50', '30', '20');

    // Edita a rubrica do critério Participação.
    const criterio = page
        .getByText('Participação', { exact: true })
        .locator(
            'xpath=ancestor::div[.//button[normalize-space()="Editar rubricas"]][1]'
        );

    await criterio.getByRole('button', {
      name: 'Editar rubricas',
      exact: true,
    }).click();

    const modal = page.getByRole('dialog');

    await expect(modal).toBeVisible();

    const novaDescricao = 'Participação excelente - rubrica E2E atualizada';

    await modal
        .getByPlaceholder('Descrição do nível esperado...')
        .nth(4)
        .fill(novaDescricao);

    await modal.getByRole('button', {
      name: 'Salvar',
      exact: true,
    }).click();

    await expect(modal).toBeHidden();

    const botaoSalvar = page.getByRole('button', {
      name: 'Salvar alterações',
      exact: true,
    });

    await expect(botaoSalvar).toBeEnabled();

    const [resposta] = await Promise.all([
      page.waitForResponse(
          response =>
              response.url() === `${API_URL}/api/turmas/${turma.id}` &&
              response.request().method() === 'PUT'
      ),
      botaoSalvar.click(),
    ]);

    expect(resposta.status()).toBe(200);

    await expect(page).toHaveURL(
        new RegExp(`/turmas/${turma.id}/?$`)
    );

    // Verifica a persistência dos pesos gerais.
    const respostaTurma = await request.get(
        `${API_URL}/api/turmas/${turma.id}`,
        { headers }
    );

    expect(respostaTurma.ok()).toBeTruthy();

    expect(await respostaTurma.json()).toMatchObject({
      modeloId: modelo.id,
      pesoTutor: 80,
      pesoAutovaliacao: 10,
      pesoAvaliacaoPares: 10,
    });

    // Verifica os critérios e as rubricas.
    const respostaConfiguracao = await request.get(
        urlConfiguracao,
        { headers }
    );

    expect(respostaConfiguracao.ok()).toBeTruthy();

    const configuracaoAtual = await respostaConfiguracao.json();

    expect(configuracaoAtual).toHaveLength(3);

    expect(configuracaoAtual).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            nome: 'Participação',
            peso: 50,
            rubricas: expect.arrayContaining([
              expect.objectContaining({
                nivelOrdem: 5,
                descricaoCustomizada: novaDescricao,
              }),
            ]),
          }),
          expect.objectContaining({
            nome: 'Colaboração',
            peso: 30,
          }),
          expect.objectContaining({
            nome: 'Entrega',
            peso: 20,
          }),
        ])
    );

    // Confirma que a estrutura original foi preservada.
    for (const original of configuracaoOriginal) {
      const atual = configuracaoAtual.find(
          (item: { criterioModeloId: string }) =>
              item.criterioModeloId === original.criterioModeloId
      );

      expect(atual).toBeDefined();

      expect(atual.rubricas).toHaveLength(
          original.rubricas.length
      );

      for (const rubrica of original.rubricas) {
        expect(atual.rubricas).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                rubricaModeloId: rubrica.rubricaModeloId,
                nivelOrdem: rubrica.nivelOrdem,
                percentual: rubrica.percentual,
              }),
            ])
        );
      }
    }

    // Confirma os valores ao reabrir a edição.
    await page.goto(`/turmas/${turma.id}/editar`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByLabel('Tutor (%)', { exact: true })
    ).toHaveValue('80');

    await expect(
        page.getByLabel('Peso Participação', { exact: true })
    ).toHaveValue('50');

    await page
        .getByText('Participação', { exact: true })
        .locator(
            'xpath=ancestor::div[.//button[normalize-space()="Editar rubricas"]][1]'
        )
        .getByRole('button', {
          name: 'Editar rubricas',
          exact: true,
        })
        .click();

    await expect(
        page.getByRole('dialog')
            .getByPlaceholder('Descrição do nível esperado...')
            .nth(4)
    ).toHaveValue(novaDescricao);

    // Verifica que a avaliação antiga não foi alterada.
    const avaliacaoPreservada = await buscarAvaliacaoAluno(
        request, tutor.token, sessaoAntiga.id, alunoId
    );

    expect(avaliacaoPreservada).toEqual(avaliacaoAntiga);

// Cria uma sessão após a alteração dos pesos.
    const sessaoNova = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: adicionarDias(turma.dataInicioPeriodo, 12),
          status: 'EM_ANDAMENTO',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    await realizarAvaliacoes(sessaoNova.id);

    await concluirSessao(request, tutor.token, sessaoNova);

    const avaliacaoNova = await buscarAvaliacaoAluno(
        request, tutor.token, sessaoNova.id, alunoId
    );

    expect(avaliacaoNova.notaTutorSessao).toBe(10);
    expect(avaliacaoNova.notaSessaoFinal).toBe(9.4);

// Verifica os pesos dos critérios de cada sessão.
    const pesosAntigos: Record<string, number> = {
      Participação: 40,
      Colaboração: 30,
      Entrega: 30,
    };

    const pesosNovos: Record<string, number> = {
      Participação: 50,
      Colaboração: 30,
      Entrega: 20,
    };

    for (const criterio of modelo.criterios) {
      expect(avaliacaoPreservada.itens).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              criterioModeloId: criterio.id,
              pesoCriterioMomento: pesosAntigos[criterio.nome],
            }),
          ])
      );

      expect(avaliacaoNova.itens).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              criterioModeloId: criterio.id,
              pesoCriterioMomento: pesosNovos[criterio.nome],
            }),
          ])
      );
    }

    // Avalia, após a edição, uma sessão criada com os pesos antigos.
    const sessaoIniciada = await alterarStatusSessao(
        request,
        tutor.token,
        sessaoPlanejadaAntiga,
        'EM_ANDAMENTO'
    );

    await realizarAvaliacoes(sessaoIniciada.id);

    await concluirSessao(request, tutor.token, sessaoIniciada);

    const avaliacaoPosterior = await buscarAvaliacaoAluno(
        request,
        tutor.token,
        sessaoIniciada.id,
        alunoId
    );

// Mesmo avaliada depois da edição, deve utilizar os pesos antigos.
    expect(avaliacaoPosterior.notaTutorSessao).toBe(10);
    expect(avaliacaoPosterior.notaSessaoFinal).toBe(8.5);

    for (const criterio of modelo.criterios) {
      expect(avaliacaoPosterior.itens).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              criterioModeloId: criterio.id,
              pesoCriterioMomento: pesosAntigos[criterio.nome],
            }),
          ])
      );
    }
  });
});
