import {
    beforeAll,
    afterEach,
    afterAll,
} from 'vitest';

import '@testing-library/jest-dom';
import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';

import { server } from '../mocks/server';

Object.defineProperty(globalThis, 'File', {
    value: NodeFile,
    writable: true,
    configurable: true,
});

Object.defineProperty(globalThis, 'Blob', {
    value: NodeBlob,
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
