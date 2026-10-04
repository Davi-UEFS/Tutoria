import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import VerticalLogo from '../shared/components/VerticalLogo';

describe('VerticalLogo', () => {
    it('renderiza com os atributos de imagem e dimensões padrão', () => {
        render(<VerticalLogo />);
        const img = screen.getByAltText('Tutoria Logo Vertical');

        expect(img).toBeInTheDocument();
        expect(img).toHaveAttribute('width', '247');
        expect(img).toHaveAttribute('height', '53');
        expect(img).toHaveAttribute('loading', 'eager');
    });

    it('aplica dimensões customizadas e classe CSS', () => {
        render(<VerticalLogo width={120} height={30} className="custom-logo" />);
        const img = screen.getByAltText('Tutoria Logo Vertical');

        expect(img).toHaveAttribute('width', '120');
        expect(img).toHaveAttribute('height', '30');
        expect(img).toHaveClass('custom-logo');
    });
});