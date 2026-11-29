import { expect, test, type Page } from '@playwright/test';
import { API_URL, FRONTEND_URL } from '../support/ambiente.js';

import { realizarLogin } from '../support/autenticacao.js';

import { criarUsuario } from '../support/usuarios.js';
import { verificarInscricao } from '../support/inscricoes.js';

import {
  prepararTurma,
  prepararCenarioTurma,
  prepararFormularioValido,
  preencherDadosBasicosTurma,
  preencherPesosAvaliacao,
  preencherPesosCriterios,
  obterBotaoCriar,
  enviarFormularioTurma,
  verificarQuantidadeTurmas,
  verificarCampoObrigatorio,
} from '../support/turmas.js';

test.describe('B01 - Criação de turma', () => {
  test('B01 - tutor cria turma com configurações válidas', async ({
                                                                    page,
                                                                    request,
                                                                  }) => {
    test.setTimeout(60_000);

    // Preparação
    const { tutor, modelo, dados } =
        await prepararFormularioValido(page, request, 'B01');

    const headers = {
      Authorization: `Bearer ${tutor.token}`,
    };

    // Execução
    await preencherPesosCriterios(page, '50', '30', '20');

    await expect(
        page.getByText('Soma dos pesos da avaliação: 100%', {
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByLabel('Peso Participação', { exact: true })
    ).toHaveValue('50');

    await expect(
        page.getByLabel('Peso Colaboração', { exact: true })
    ).toHaveValue('30');

    await expect(
        page.getByLabel('Peso Entrega', { exact: true })
    ).toHaveValue('20');

    await expect(obterBotaoCriar(page)).toBeEnabled();

    const resposta = await enviarFormularioTurma(page);

    expect(resposta.status()).toBe(201);

    const turmaCriada = await resposta.json();

    expect(turmaCriada.id).toBeTruthy();

    // Verificação da listagem e persistência
    await page.goto('/professor/turmas');

    await expect(
        page.getByText(dados.nome, { exact: true })
    ).toBeVisible();

    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await expect(
        page.getByText(dados.nome, { exact: true })
    ).toBeVisible();

    // Consulta os dados persistidos
    const consultaTurma = await request.get(
        `${API_URL}/api/turmas/${turmaCriada.id}`,
        { headers }
    );

    await expect(consultaTurma).toBeOK();

    const turmaPersistida = await consultaTurma.json();

    expect(turmaPersistida).toMatchObject({
      id: turmaCriada.id,
      nome: dados.nome,
      nomeDisciplina: dados.disciplina,
      professorNome: tutor.nome,
      dataInicioPeriodo: dados.dataInicio,
      dataFimPeriodo: dados.dataFim,
      cargaHoraria: Number(dados.cargaHoraria),
      ativa: true,
      bloqueada: false,
      autoavaliacao: true,
      avaliacaoPares: true,
      bonusPapelMaximo: 1.5,
      modeloId: modelo.id,
    });

    // Pesos das fontes de avaliação
    expect(turmaPersistida.pesoTutor).toBe(50);
    expect(turmaPersistida.pesoAutovaliacao).toBe(25);
    expect(turmaPersistida.pesoAvaliacaoPares).toBe(25);

    // Dados de convite
    expect(turmaPersistida.codigoConvite)
        .toEqual(expect.any(String));

    expect(turmaPersistida.codigoConvite.trim())
        .not.toBe('');

    expect(turmaPersistida.linkAcesso)
        .toEqual(expect.any(String));

    expect(turmaPersistida.linkAcesso.trim())
        .not.toBe('');

    // Critérios persistidos
    const consultaCriterios = await request.get(
        `${API_URL}/api/turmas/${turmaCriada.id}/configuracao-avaliacao`,
        { headers }
    );

    await expect(consultaCriterios).toBeOK();

    const criterios = await consultaCriterios.json();

    expect(criterios).toHaveLength(3);

    expect(criterios).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            nome: 'Participação',
            peso: 50,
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

    // Rubricas vinculadas
    for (const criterio of criterios) {
      expect(criterio.rubricas).toHaveLength(5);
    }
  });
});

test.describe('B02 - Validações de criação de turma', () => {
  test.describe.configure({ timeout: 60_000 });

  // Pesos inválidos das fontes de avaliação
  const cenariosPesosInvalidos = [
    { pesoTutor: '40', soma: 90 },
    { pesoTutor: '60', soma: 110 },
  ];

  for (const cenario of cenariosPesosInvalidos) {
    test(`impede criação com pesos de avaliação somando ${cenario.soma}%`, async ({
                                                                                    page,
                                                                                    request,
                                                                                  }) => {
      // Preparação
      const { tutor } = await prepararFormularioValido(
          page,
          request,
          'B02'
      );

      // Execução
      await page.getByLabel('Tutor (%)', {
        exact: true,
      }).fill(cenario.pesoTutor);

      // Verificação
      await expect(
          page.getByText(
              `Soma dos pesos da avaliação: ${cenario.soma}%`,
              { exact: true }
          )
      ).toBeVisible();

      await expect(obterBotaoCriar(page)).toBeDisabled();

      await verificarQuantidadeTurmas(
          request,
          tutor.token,
          0
      );
    });
  }

  // Pesos dos critérios
  const cenariosPesosCriterios = [
    {
      participacao: '30',
      colaboracao: '30',
      entrega: '30',
      soma: 90,
      valido: false,
    },
    {
      participacao: '50',
      colaboracao: '30',
      entrega: '30',
      soma: 110,
      valido: false,
    },
    {
      participacao: '0',
      colaboracao: '0',
      entrega: '0',
      soma: 0,
      valido: true,
    },
    {
      participacao: '40',
      colaboracao: '30',
      entrega: '30',
      soma: 100,
      valido: true,
    },
  ];

  for (const cenario of cenariosPesosCriterios) {
    test(`valida critérios somando ${cenario.soma}%`, async ({
                                                               page,
                                                               request,
                                                             }) => {
      // Preparação
      const { tutor } = await prepararFormularioValido(
          page,
          request,
          'B02'
      );

      // Execução
      await preencherPesosCriterios(
          page,
          cenario.participacao,
          cenario.colaboracao,
          cenario.entrega
      );

      // Verificação
      if (cenario.valido) {
        await expect(obterBotaoCriar(page)).toBeEnabled();

        const resposta = await enviarFormularioTurma(page);

        expect(resposta.status()).toBe(201);
      } else {
        await expect(obterBotaoCriar(page)).toBeDisabled();
      }

      await verificarQuantidadeTurmas(
          request,
          tutor.token,
          cenario.valido ? 1 : 0
      );
    });
  }

  // Campos obrigatórios
  const camposObrigatorios = [
    {
      nome: 'nome da turma',
      localizar: (page: Page) =>
          page.getByPlaceholder('EXA 616 - T01'),
    },
    {
      nome: 'disciplina',
      localizar: (page: Page) =>
          page.getByPlaceholder('EX: Algoritmos e Programação I'),
    },
    {
      nome: 'carga horária',
      localizar: (page: Page) =>
          page.getByPlaceholder('60'),
    },
    {
      nome: 'data inicial',
      localizar: (page: Page) =>
          page.locator('input[type="date"]').nth(0),
    },
    {
      nome: 'data final',
      localizar: (page: Page) =>
          page.locator('input[type="date"]').nth(1),
    },
  ];

  for (const campo of camposObrigatorios) {
    test(`impede criação sem ${campo.nome}`, async ({
                                                      page,
                                                      request,
                                                    }) => {
      // Preparação
      const { tutor } = await prepararFormularioValido(
          page,
          request,
          'B02'
      );

      // Execução e validação do campo
      await verificarCampoObrigatorio(
          page,
          campo.localizar(page)
      );

      // Verificação da persistência
      await verificarQuantidadeTurmas(
          request,
          tutor.token,
          0
      );
    });
  }

  // Datas invertidas
  test('impede criação de turma com datas invertidas', async ({
                                                                page,
                                                                request,
                                                              }) => {
    // Preparação
    const { tutor, dados } = await prepararFormularioValido(
        page,
        request,
        'B02'
    );

    // Execução
    await page.locator('input[type="date"]').nth(0)
        .fill(dados.dataFim);

    await page.locator('input[type="date"]').nth(1)
        .fill(dados.dataInicio);

    const resposta = await enviarFormularioTurma(page);

    // Verificação
    expect(resposta.status()).toBe(409);

    const corpo = await resposta.json();

    const mensagemEsperada =
        'A data final do período não pode ser anterior à data de início.';

    expect(corpo.erro).toBe(mensagemEsperada);

    await expect(
        page.getByText(mensagemEsperada, { exact: true })
    ).toBeVisible();

    await verificarQuantidadeTurmas(
        request,
        tutor.token,
        0
    );
  });

  // Modelo estrutural obrigatório
  test('impede criação sem modelo estrutural', async ({
                                                        page,
                                                        request,
                                                      }) => {
    // Preparação
    const { tutor, dados } = await prepararCenarioTurma(
        page,
        request,
        'B02'
    );

    // Preenche todos os campos, exceto o modelo
    await preencherDadosBasicosTurma(page, dados);

    await page.getByLabel('Máximo (pontos)').fill('1.5');

    await preencherPesosAvaliacao(page);

    // Verificação
    await expect(
        page.getByText('Soma dos pesos da avaliação: 100%', {
          exact: true,
        })
    ).toBeVisible();

    await expect(obterBotaoCriar(page)).toBeDisabled();

    await verificarQuantidadeTurmas(
        request,
        tutor.token,
        0
    );
  });
});

test.describe('B03 - Convite da turma', () => {

  test('tutor copia o código e o link de convite', async ({
                                                            page,
                                                            request,
                                                            context,
                                                          }) => {
    test.setTimeout(60_000);

    // Arrange: prepara os recursos necessários.
    const { tutor, turma } = await prepararTurma(request, 'B03');

    const consulta = await request.get(
        `${API_URL}/api/turmas/${turma.id}`,
        {
          headers: {
            Authorization: `Bearer ${tutor.token}`,
          },
        }
    );

    await expect(consulta).toBeOK();

    const turmaPersistida = await consulta.json();

    const codigoEsperado = turmaPersistida.codigoConvite;
    const linkEsperado = turmaPersistida.linkAcesso;

    expect(codigoEsperado).toBeTruthy();
    expect(linkEsperado).toBeTruthy();

    await context.grantPermissions([
      'clipboard-read',
      'clipboard-write',
    ]);

    await realizarLogin(page, tutor);

    await page.goto(`/turmas/${turma.id}`);

    await expect(
        page.getByRole('heading', {
          name: turma.nome,
          exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByText(codigoEsperado, { exact: true })
    ).toBeVisible();

    // Act: copia o código.
    await page.getByRole('button', {
      name: 'Copiar',
      exact: true,
    }).click();

    // Assert: verifica a mensagem e o conteúdo copiado.
    await expect(
        page.getByText('Código copiado!', { exact: true })
    ).toBeVisible();

    await expect.poll(async () => {
      return await page.evaluate(
          () => navigator.clipboard.readText()
      );
    }).toBe(codigoEsperado);

    // Act: copia o link.
    await page.getByRole('button', {
      name: 'Copiar link de acesso da turma',
      exact: true,
    }).click();

    // Assert: verifica a mensagem e o link copiado.
    await expect(
        page.getByText('Link de acesso copiado!', { exact: true })
    ).toBeVisible();

    await expect.poll(async () => {
      return await page.evaluate(
          () => navigator.clipboard.readText()
      );
    }).toBe(linkEsperado);

    // Verifica se o convite permanece disponível após recarregar.
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(
        page.getByText(codigoEsperado, { exact: true })
    ).toBeVisible();

    await expect(
        page.getByRole('button', {
          name: 'Copiar link de acesso da turma',
          exact: true,
        })
    ).toBeEnabled();

    // Limpa o clipboard para não validar um valor antigo.
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await page.getByRole('button', {
      name: 'Copiar link de acesso da turma',
      exact: true,
    }).click();
    await expect.poll(() => page.evaluate(
        () => navigator.clipboard.readText()
    )).toBe(linkEsperado);
  });

  test('aluno autenticado acessa o convite e ingressa na turma', async ({
                                                                          page, request,
                                                                        }) => {
    test.setTimeout(60_000);
    const { turma } = await prepararTurma(request, 'B03');
    const aluno = await criarUsuario(request, 'aluno');
    expect(turma.linkAcesso).toBe(`${FRONTEND_URL}/entrar/${turma.codigoConvite}`);
    await verificarInscricao(request, aluno.token, turma.id, 0);

    await realizarLogin(page, aluno);
    await expect(page).toHaveURL('/aluno/turmas');
    await page.goto(turma.linkAcesso);
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: 'Entrar em sala', exact: true })).toBeVisible();
    await expect(modal.getByPlaceholder('Ex: AFF36B')).toHaveValue(turma.codigoConvite);
    await verificarInscricao(request, aluno.token, turma.id, 0);

    const respostaInscricao = page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === API_URL && url.pathname === '/api/turmas/inscricao'
          && response.request().method() === 'POST';
    });
    await modal.getByRole('button', { name: 'Entrar', exact: true }).click();
    const resposta = await respostaInscricao;
    expect(resposta.ok()).toBe(true);
    expect((await resposta.json()).turma_id).toBe(turma.id);
    await expect(page).toHaveURL('/aluno/turmas');
    await expect(modal).not.toBeVisible();
    await expect(
        page.getByRole('heading', {
          name: turma.nome,
          exact: true,
        })
    ).toBeVisible();    await verificarInscricao(request, aluno.token, turma.id, 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(
        page.getByRole('heading', {
          name: turma.nome,
          exact: true,
        })
    ).toBeVisible();  });

  test('visitante precisa se autenticar antes de ingressar pelo convite', async ({
                                                                                   page, request,
                                                                                 }) => {
    test.setTimeout(60_000);
    const { tutor, turma } = await prepararTurma(request, 'B03');
    const aluno = await criarUsuario(request, 'aluno');
    expect(turma.linkAcesso).toBe(`${FRONTEND_URL}/entrar/${turma.codigoConvite}`);

    await page.goto(turma.linkAcesso);
    await expect(page).toHaveURL('/login');
    await expect(page.getByPlaceholder('nome@exemplo.com')).toBeVisible();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    const consultaAlunos = await request.get(`${API_URL}/api/turmas/${turma.id}/alunos`, {
      headers: { Authorization: `Bearer ${tutor.token}` },
    });
    await expect(consultaAlunos).toBeOK();
    expect((await consultaAlunos.json()).totalElements).toBe(0);

    await page.getByPlaceholder('nome@exemplo.com').fill(aluno.email);
    await page.getByPlaceholder('Digite sua senha').fill(aluno.senha);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).not.toHaveURL('/login');
    await verificarInscricao(request, aluno.token, turma.id, 0);

    // O fluxo atual não preserva automaticamente o convite após o login.
    await page.goto(turma.linkAcesso);
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByPlaceholder('Ex: AFF36B')).toHaveValue(turma.codigoConvite);
    const respostaInscricao = page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === API_URL && url.pathname === '/api/turmas/inscricao'
          && response.request().method() === 'POST';
    });
    await modal.getByRole('button', { name: 'Entrar', exact: true }).click();
    const resposta = await respostaInscricao;
    expect(resposta.ok()).toBe(true);
    expect((await resposta.json()).turma_id).toBe(turma.id);
    await expect(page).toHaveURL('/aluno/turmas');
    await expect(
        page.getByRole('heading', {
          name: turma.nome,
          exact: true,
        })
    ).toBeVisible();    await verificarInscricao(request, aluno.token, turma.id, 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(
        page.getByRole('heading', {
          name: turma.nome,
          exact: true,
        })
    ).toBeVisible();  });
});
