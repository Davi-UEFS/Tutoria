import { test, expect } from '@playwright/test';
import { ALUNO_CRED} from '../support/users';

test.describe('Login', () => {
    test('aluno válido entra no sistema', async ({ page }) => {
        await page.goto('/login'); // AJUSTAR
        await page.getByPlaceholder(/nome@exemplo.com/i).fill(ALUNO_CRED.email);
        await page.getByPlaceholder(/Digite sua senha/i).fill(ALUNO_CRED.password);
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page).toHaveURL(/aluno\/turmas/);
    });

    test('senha incorreta mostra erro e permanece no login', async ({ page }) => {
        await page.goto('/login');
        await page.getByPlaceholder(/nome@exemplo.com/i).fill(ALUNO_CRED.email);
        await page.getByPlaceholder(/Digite sua senha/i).fill("senha-errada");
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByTestId("error-message")).toBeVisible();
        await expect(page).toHaveURL(/login/);
    });
});