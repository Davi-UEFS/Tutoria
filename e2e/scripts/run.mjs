import { spawn } from 'node:child_process';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const e2eDir = fileURLToPath(new URL('..', import.meta.url));
const repoDir = dirname(e2eDir);
const lockDir = join(e2eDir, '.runner-lock');
const composeArgs = ['compose', '-f', join(e2eDir, 'docker-compose.e2e.yml')];
const windows = process.platform === 'win32';
let child;
let childIsPlaywright = false;
let interrupted;
let locked = false;
let databaseOwned = false;

try {
  process.loadEnvFile(join(e2eDir, '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
process.env.E2E_RUN_ID = randomUUID();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    interrupted ??= signal;
    // O Playwright encerra os webServers antes de devolver o controle ao runner.
    if (windows && childIsPlaywright && signal === 'SIGINT') return;
    child?.kill(childIsPlaywright ? 'SIGINT' : signal);
  });
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    childIsPlaywright = command === process.execPath;
    child = spawn(command, args, {
      cwd: e2eDir,
      stdio: 'inherit',
      // No Windows, o Playwright compartilha a saída e o Ctrl+C do terminal.
      detached: childIsPlaywright && !windows,
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      child = undefined;
      childIsPlaywright = false;
      resolve(code ?? (signal === 'SIGINT' ? 130 : 143));
    });
  });
}

async function requireSuccess(command, args) {
  const code = await run(command, args);
  if (code !== 0 || interrupted) {
    throw new Error(`${command} não concluiu com sucesso (código ${code}).`);
  }
}

async function checkPort(port) {
  await new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', () => reject(new Error(
      `Porta ${port} indisponível. Encerre o ambiente e2e anterior antes de iniciar outra suíte.`,
    )));
    server.listen(port, '127.0.0.1', () => server.close(resolve));
  });
}

try {
  try {
    await mkdir(lockDir);
    locked = true;
    await writeFile(join(lockDir, 'pid'), String(process.pid));
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error('Já existe uma execução e2e. Se ela terminou à força, confira os processos e remova e2e/.runner-lock.');
    }
    throw error;
  }

  await access(join(repoDir, 'frontend/node_modules/.bin/vite'));
  await access(join(e2eDir, 'node_modules/@playwright/test/cli.js'));
  await Promise.all([8082, 5174, 5435, 8026].map(checkPort));
  await requireSuccess('docker', ['info', '--format', '{{.ServerVersion}}']);
  await mkdir(join(e2eDir, '.logs'), { recursive: true });
  if (interrupted) throw new Error('Execução interrompida.');

  databaseOwned = true;
  console.log('Preparando banco e captura de e-mails exclusivos do Playwright...');
  await requireSuccess('docker', [...composeArgs, 'down']);
  await requireSuccess('docker', [...composeArgs, 'up', '-d', '--wait']);

  console.log('Aguardando backend e frontend; logs em e2e/.logs/.');
  process.exitCode = await run(process.execPath, [
    join(e2eDir, 'node_modules/@playwright/test/cli.js'),
    'test',
    ...process.argv.slice(2),
  ]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (databaseOwned) {
    console.log('Encerrando banco e captura de e-mails do Playwright...');
    try {
      const code = await run('docker', [...composeArgs, 'down']);
      if (code !== 0) process.exitCode = 1;
    } catch (error) {
      console.error(`Não foi possível encerrar o banco: ${error.message}`);
      process.exitCode = 1;
    }
  }
  if (locked) await rm(lockDir, { recursive: true, force: true });
  if (interrupted) process.exitCode = interrupted === 'SIGINT' ? 130 : 143;
}
