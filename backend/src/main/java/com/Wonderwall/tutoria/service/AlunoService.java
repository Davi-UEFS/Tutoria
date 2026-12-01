package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.usuario.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@AllArgsConstructor
public class AlunoService {
    private final UsuarioMapper usuarioMapper;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FotoService fotoService;
    private final EmailConfirmacaoService emailConfirmacaoService;


    // Recebe os dados de um aluno e cadastra ele no app
// Recebe os dados do aluno e o arquivo de foto, cadastra no R2 e no banco
    @Transactional
    public AlunoResponseDTO cadastroAluno(AlunoRequestDTO dadosAluno, MultipartFile foto) {

        // 1. Validações de duplicidade em primeiro lugar (evita processamento desnecessário)
        if (userRepository.existsByEmail(dadosAluno.email())) {
            throw new RegraDeNegocioException("E-mail já cadastrado");
        }

        if (userRepository.existsByMatricula(dadosAluno.matricula())) {
            throw new RegraDeNegocioException("Matrícula já cadastrada");
        }


        if (dadosAluno.senha().length() < 6) {
            throw new RegraDeNegocioException("A senha deve ter no mínimo 6 caracteres");
        }

        // 2. Upload da foto para o Cloudflare R2
        String chaveArquivoR2 = fotoService.uploadFoto(foto);

        try {
            // 3. Mapeamento e preparação da entidade
            var novoAluno = usuarioMapper.toEntity(dadosAluno);
            novoAluno.setSenhaHash(passwordEncoder.encode(dadosAluno.senha()));
            novoAluno.setFotoPerfilUrl(chaveArquivoR2);
            novoAluno.setTipo(Role.ALUNO);
            novoAluno.setAtivo(false);

            // 4. Persistência no banco
            var alunoSalvo = userRepository.save(novoAluno);

            // 5. Confirma o endereço de email antes de liberar o acesso
            emailConfirmacaoService.enviarCodigo(alunoSalvo);

            // 6. Retorno do DTO de resposta
            return usuarioMapper.toResponse(alunoSalvo, fotoService);

        } catch (Exception ex) {
            // Se algo der errado no salvamento, deleta a foto enviada para o R2
            fotoService.deletarFoto(chaveArquivoR2);

            // Re-lança a exceção original para acionar o @Transactional rollback do banco
            throw ex;
        }

    }

    // Lógica do GET /api/alunos (Paginado e com filtro opcional)
    public Page<AlunoResponseDTO> listarAlunos(String nome, boolean incluirInativos, Pageable pageable) {
        Page<Usuario> paginaUsuarios;

        if (nome != null && !nome.isEmpty()) {
            if (incluirInativos) {
                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipo(nome, Role.ALUNO, pageable);
            } else {
                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(nome, Role.ALUNO, pageable);
            }
        } else {
            if (incluirInativos) {
                paginaUsuarios = userRepository.findByTipo(Role.ALUNO, pageable);
            } else {
                paginaUsuarios = userRepository.findByTipoAndAtivoTrue(Role.ALUNO, pageable);
            }
        }

        return paginaUsuarios.map(usuario -> usuarioMapper.toResponse(usuario, fotoService));
    }

}