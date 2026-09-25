import {
    beforeAll,
    afterEach,
    afterAll,
} from 'vitest';

import '@testing-library/jest-dom';
import { File as NodeFile } from 'node:buffer';

import { server } from '../mocks/server';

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