import { expect, type APIRequestContext } from '@playwright/test';
import { EMAIL_URL } from './ambiente.js';

interface EmailCapturado {
  id: string;
  html: string;
}

export async function aguardarEmail(
  request: APIRequestContext,
  destinatario: string,
  assunto: string,
  ignorarId?: string,
): Promise<EmailCapturado> {
  let email: EmailCapturado | undefined;
  await expect.poll(async () => {
    const resposta = await request.post(`${EMAIL_URL}/__admin/requests/find`, {
      data: { method: 'POST', urlPath: '/v3/smtp/email' },
    });
    expect(resposta.status(), 'Consulta à captura HTTP de e-mails').toBe(200);
    const { requests } = await resposta.json() as {
      requests: { id?: string; loggedDate: number; body: string }[];
    };
    for (const registro of requests) {
      const corpo = JSON.parse(registro.body) as {
        to: { email: string }[]; subject: string; htmlContent: string;
      };
      const id = registro.id ?? String(registro.loggedDate);
      if (id !== ignorarId && corpo.subject === assunto && corpo.to.some(to => to.email === destinatario)) {
        email = { id, html: corpo.htmlContent };
        return true;
      }
    }
    return false;
  }, { message: 'O e-mail exclusivo do cenário deve chegar à captura HTTP', timeout: 10_000 }).toBe(true);
  return email!;
}

export function extrairCodigo(html: string): string {
  const codigo = html.match(/<span\b[^>]*>\s*(\d{6})\s*<\/span>/i)?.[1];
  if (!codigo) throw new Error('O e-mail capturado não contém um código de seis dígitos');
  return codigo;
}

export function extrairSenhaTemporaria(html: string): string {
  const senha = html.match(/SENHA TEMPORÁRIA\s*<\/p>\s*<p\b[^>]*>\s*([A-Za-z0-9]{8})\s*<\/p>/i)?.[1];
  if (!senha) throw new Error('O e-mail capturado não contém a senha temporária');
  return senha;
}
