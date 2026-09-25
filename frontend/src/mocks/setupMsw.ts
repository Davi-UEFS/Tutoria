import {
    beforeAll,
    afterEach,
    afterAll,
    beforeEach,
    describe,
    it,
    expect,
    vi,
} from 'vitest';

import '@testing-library/jest-dom';
import { File as NodeFile } from 'node:buffer';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';

import { server } from '../mocks/server';
import { erroBackend } from '../mocks/handlers';

import CadastroAlunoPage from '../pages/cadastroAlunoPage';

Object.defineProperty(globalThis, 'File', {
    value: NodeFile,
    writable: true,
    configurable: true,
});

beforeAll(() => {
    server.listen({
        onUnhandledRequest: 'error',
    });

    URL.createObjectURL = () => 'blob:mock-url';
    URL.revokeObjectURL = () => {};
});

afterEach(() => {
    server.resetHandlers();
});

afterAll(() => {
    server.close();
});