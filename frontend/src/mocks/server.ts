import { setupServer } from 'msw/node';
import { handlers } from './handlers';

// Servidor MSW rodando em Node (não no browser), para interceptar as
// chamadas fetch/axios durante os testes do Vitest (que roda em jsdom).
export const server = setupServer(...handlers);