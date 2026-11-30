import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DesktopBrandPanel from './DesktopBrandPanel';

describe('DesktopBrandPanel', () => {
    it('renderiza textos padrão e logo negativo', () => {
        render(<DesktopBrandPanel />);

        expect(screen.getByAltText('Tutoria Logo Vertical')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', {
                name: 'Desenvolva habilidades resolvendo problemas reais.',
                hidden: true,
            }),
        ).toBeInTheDocument();
        expect(screen.getByText(/Tutoria\. Todos os direitos reservados\./)).toBeInTheDocument();
    });

    it('aceita título, descrição e copyright customizados', () => {
        render(
            <DesktopBrandPanel
                title="Título customizado"
                description="Descrição customizada"
                copyright="© 2026 Custom"
            />,
        );

        expect(
            screen.getByRole('heading', { name: 'Título customizado', hidden: true }),
        ).toBeInTheDocument();
        expect(screen.getByText('Descrição customizada')).toBeInTheDocument();
        expect(screen.getByText('© 2026 Custom')).toBeInTheDocument();
    });
});
