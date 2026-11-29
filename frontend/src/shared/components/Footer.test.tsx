import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Footer from './Footer';

describe('Footer', () => {
    it('exibe o texto institucional e o link para Termos de Uso', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>,
        );

        expect(screen.getByText('Tutoria · Apoio à aprendizagem PBL')).toBeInTheDocument();
        const link = screen.getByRole('link', { name: 'Termos de Uso' });
        expect(link).toHaveAttribute('href', '/termos-de-uso');
    });
});
