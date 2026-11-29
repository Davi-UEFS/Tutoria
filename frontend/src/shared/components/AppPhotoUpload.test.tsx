import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AppPhotoUpload from './AppPhotoUpload';

describe('AppPhotoUpload', () => {
    it('exibe estado vazio com indicação de obrigatoriedade e formatos aceitos', () => {
        render(<AppPhotoUpload required maxSizeMB={2} />);

        expect(screen.getByText('Carregar fotografia de perfil')).toBeInTheDocument();
        expect(screen.getByText(/Obrigatória para o carômetro/i)).toBeInTheDocument();
        expect(screen.getByText(/PNG ou JPEG até 2 MB/i)).toBeInTheDocument();
        expect(screen.getByText('Escolher foto')).toBeInTheDocument();
    });

    it('rejeita arquivo com tipo MIME não aceito e exibe mensagem de erro', () => {
        const onChange = vi.fn();
        const { container } = render(<AppPhotoUpload onChange={onChange} />);
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;

        const pdf = new File(['%PDF'], 'documento.pdf', { type: 'application/pdf' });
        fireEvent.change(input, { target: { files: [pdf] } });

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByText('Formato inválido. Envie uma imagem PNG ou JPG.')).toBeInTheDocument();
    });

    it('rejeita arquivo acima do limite maxSizeMB', () => {
        const onChange = vi.fn();
        const { container } = render(<AppPhotoUpload onChange={onChange} maxSizeMB={1} />);
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;

        const grande = new File([new Uint8Array(1024 * 1024 + 10)], 'grande.png', {
            type: 'image/png',
        });
        fireEvent.change(input, { target: { files: [grande] } });

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByText('Arquivo muito grande. O limite é 1 MB.')).toBeInTheDocument();
    });

    it('aceita imagem válida via input e via drag-and-drop, limpando erro anterior', () => {
        const onChange = vi.fn();
        const { container } = render(<AppPhotoUpload onChange={onChange} />);
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;

        // Dispara erro primeiro
        const invalido = new File(['txt'], 'a.txt', { type: 'text/plain' });
        fireEvent.change(input, { target: { files: [invalido] } });
        expect(screen.getByText(/Formato inválido/i)).toBeInTheDocument();

        // Seleciona arquivo válido via input
        const valido = new File(['png'], 'perfil.png', { type: 'image/png' });
        fireEvent.change(input, { target: { files: [valido] } });

        expect(onChange).toHaveBeenCalledWith(valido);
        expect(screen.queryByText(/Formato inválido/i)).not.toBeInTheDocument();

        // Envia outro arquivo via drag-and-drop
        const dropZone = screen.getByText('Carregar fotografia de perfil').parentElement!.parentElement!;
        const dropFile = new File(['jpg'], 'drop.jpg', { type: 'image/jpeg' });
        fireEvent.dragOver(dropZone);
        fireEvent.drop(dropZone, { dataTransfer: { files: [dropFile] } });

        expect(onChange).toHaveBeenLastCalledWith(dropFile);
    });

    it('exibe nome do arquivo e opção "Trocar foto" quando value está preenchido', () => {
        const foto = new File(['img'], 'minha-foto.png', { type: 'image/png' });
        render(<AppPhotoUpload value={foto} />);

        expect(screen.getByText('minha-foto.png')).toBeInTheDocument();
        expect(screen.getByText('Trocar foto')).toBeInTheDocument();
        expect(screen.queryByText('Escolher foto')).not.toBeInTheDocument();
    });
});
