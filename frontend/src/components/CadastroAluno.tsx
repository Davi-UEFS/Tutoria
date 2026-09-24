import React, { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { alunoService } from '../services/alunoService';

export const CadastroAluno: React.FC = () => {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [matricula, setMatricula] = useState(''); // <--- Adicionado estado da matrícula
  const [foto, setFoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Manipula a seleção do arquivo de imagem
  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const arquivoSelecionado = e.target.files[0];

      // Validação rápida de tamanho (< 1MB) igual no backend
      if (arquivoSelecionado.size > 1024 * 1024) {
        setMensagem({ tipo: 'erro', texto: 'A foto deve ter no máximo 1MB.' });
        return;
      }

      setFoto(arquivoSelecionado);
      // Cria uma URL local para mostrar o preview da imagem antes do upload
      setPreviewUrl(URL.createObjectURL(arquivoSelecionado));
      setMensagem(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setMensagem(null);

    try {
      await alunoService.cadastrar({
        nome,
        email,
        senha,
        matricula, // <--- Enviando a matrícula para o service
        fotoPerfil: foto
      });

      setMensagem({ tipo: 'sucesso', texto: 'Aluno cadastrado com sucesso!' });
      // Limpa os campos
      setNome('');
      setEmail('');
      setSenha('');
      setMatricula('');
      setFoto(null);
      setPreviewUrl(null);
    } catch (err: any) {
      const mensagemErro = err.response?.data?.message || 'Erro ao realizar o cadastro.';
      setMensagem({ tipo: 'erro', texto: mensagemErro });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '2rem auto', padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h2>Cadastro de Aluno</h2>

      {mensagem && (
        <div style={{ color: mensagem.tipo === 'sucesso' ? 'green' : 'red', marginBottom: '1rem' }}>
          {mensagem.texto}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block' }}>Nome:</label>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        {/* Campo de Matrícula Adicionado */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block' }}>Número de Matrícula:</label>
          <input
            type="text"
            value={matricula}
            onChange={(e) => setMatricula(e.target.value)}
            required
            placeholder="Ex: 24159805"
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block' }}>E-mail:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block' }}>Senha:</label>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block' }}>Foto de Perfil (JPG, PNG, WEBP max 1MB):</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFotoChange}
            required
          />
        </div>

        {/* Preview da foto selecionada */}
        {previewUrl && (
          <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
            <p>Pré-visualização:</p>
            <img
              src={previewUrl}
              alt="Preview"
              style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '50%' }}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={carregando}
          style={{ width: '100%', padding: '0.75rem', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          {carregando ? 'Cadastrando...' : 'Cadastrar'}
        </button>
      </form>
    </div>
  );
};