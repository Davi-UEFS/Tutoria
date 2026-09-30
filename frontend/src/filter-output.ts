// NA REFATORACAO, PODE JOGAR ESSE ARQUIVO PARA A PASTA DE TESTS/FILTERS/
// Filtro para ajudar no debug de testes.
// vitest.setup.ts (ou setupTests.ts)
import { beforeAll, afterAll } from 'vitest'; // Se usar Jest, importe de '@jest/globals' ou omita o import

// 1. Remove o dump de HTML gigante do React Testing Library nas falhas
process.env.DEBUG_PRINT_LIMIT = '0';

// 2. Guarda a referência original para não perder os erros reais
const originalConsoleError = console.error;

beforeAll(() => {
    console.error = (...args: any[]) => {
        // Converte os argumentos para string para facilitar a verificação
        // Usamos JSON.stringify para capturar erros de objetos (como o AxiosError inteiro)
        const logString = args.map(arg => {
            if (arg instanceof Error) return arg.stack || arg.message;
            return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
        }).join(' ');

        // 3. Adicione aqui os trechos de texto dos erros que você quer ocultar
        const blockList = [
            'Erro backend',
            'AxiosError',
            'ERR_BAD_REQUEST',
            'Request failed with status code 400',
            'Erro na integração:'
        ];

        // Verifica se o log atual contém alguma das palavras proibidas
        const isFiltered = blockList.some(term => logString.includes(term));

        // Se estiver na blocklist, apenas retorna (ignora o output)
        if (isFiltered) {
            return;
        }

        // Se não for um log filtrado, imprime normalmente (mantém expects, asserts e erros reais)
        originalConsoleError(...args);
    };
});

afterAll(() => {
    // Restaura o console original após a execução
    console.error = originalConsoleError;
});

