package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
@AllArgsConstructor
public class AlunoService {
    private final UsuarioMapper usuarioMapper;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FotoService fotoService;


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
            novoAluno.setAtivo(true);

            // 4. Persistência no banco
            var alunoSalvo = userRepository.save(novoAluno);



            // 5. Retorno do DTO de resposta
            return usuarioMapper.toResponse(alunoSalvo, fotoService);

        } catch (Exception ex) {
            // Se algo der errado no salvamento, deleta a foto enviada para o R2
            fotoService.deletarFoto(chaveArquivoR2);

            // Re-lança a exceção original para acionar o @Transactional rollback do banco
            throw ex;
        }

    }

//    //Lógica do GET /api/alunos/me ***
//    public AlunoResponseDTO buscarMeuPerfil(String emailLogado) {
//        Usuario usuario = userRepository.findByEmail(emailLogado).
//                orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));
//
//        return usuarioMapper.toResponse(usuario, fotoService);
//    }
//
//    // Lógica do GET /api/alunos (Paginado e com filtro opcional)
//    public Page<AlunoResponseDTO> listarAlunos(String nome, boolean incluirInativos, Pageable pageable) {
//        Page<Usuario> paginaUsuarios;
//
//        if (nome != null && !nome.isEmpty()) {
//            if (incluirInativos) {
//                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipo(nome, Role.ALUNO, pageable);
//            } else {
//                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(nome, Role.ALUNO, pageable);
//            }
//        } else {
//            if (incluirInativos) {
//                paginaUsuarios = userRepository.findByTipo(Role.ALUNO, pageable);
//            } else {
//                paginaUsuarios = userRepository.findByTipoAndAtivoTrue(Role.ALUNO, pageable);
//            }
//        }
//
//        return paginaUsuarios.map(usuario -> usuarioMapper.toResponse(usuario, fotoService));
//    }
//
//    // Lógica do GET /api/alunos/{id}
//    public AlunoResponseDTO buscarPorId(UUID id, boolean incluirInativos) {
//        Usuario usuario;
//
//        if (incluirInativos) {
//            usuario = userRepository.findById(id)
//                    .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));
//        } else {
//            usuario = userRepository.findByIdAndAtivoTrue(id)
//                    .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado ou inativo"));
//        }
//
//        return usuarioMapper.toResponse(usuario, fotoService);
//    }
//
//    // Lógica do DELETE /api/alunos/{id} - desativa o aluno em vez de deletar /**
//    @Transactional
//    public void deleteAluno(UUID id) { // ***
//        Usuario aluno = userRepository.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));
//
//        // Em vez de remover do banco, desativa o usuário
//        aluno.setAtivo(false);
//        userRepository.save(aluno);
//    }
//
//    public void hardDeleteAluno(UUID id) { // ***
//        Usuario aluno = userRepository.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));
//
//        // Remove o usuário do banco de dados
//        userRepository.delete(aluno);
//    }
//
//
//    public void deleteAlunoPorEmail(String emailAutenticado) { // **
//        Usuario aluno = userRepository.findByEmail(emailAutenticado).
//                orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o email: " + emailAutenticado));
//        // Em vez de remover do banco, desativa o usuário
//        aluno.setAtivo(false);
//        userRepository.save(aluno);
//    }
//
//    //UPDATE dos dados dos alunos
//    @Transactional
//    public AlunoResponseDTO atualizarAluno(UUID id, AtualizacaoAlunoDTO dados, MultipartFile foto) { // **
//        //  Busca apenas alunos ativos no banco
//        Usuario aluno = userRepository.findByIdAndAtivoTrue(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado ou inativo"));
//
//        //  Atualiza o nome se foi enviado
//        if (dados.nome() != null && !dados.nome().isBlank()) {
//            aluno.setNome(dados.nome());
//        }
//
//        //  Atualiza e valida o e-mail
//        if (dados.email() != null && !dados.email().isBlank()) {
//            if (!aluno.getEmail().equalsIgnoreCase(dados.email()) && userRepository.existsByEmail(dados.email())) {
//                throw new RegraDeNegocioException("O e-mail informado já está em uso por outra conta");
//            }
//            aluno.setEmail(dados.email());
//        }
//
//        //  Atualiza e valida a matrícula
//        if (dados.matricula() != null && !dados.matricula().isBlank()) {
//            if (!aluno.getMatricula().equalsIgnoreCase(dados.matricula()) && userRepository.existsByMatricula(dados.matricula())) {
//                throw new RegraDeNegocioException("A matrícula informada já está em uso por outra conta");
//            }
//            aluno.setMatricula(dados.matricula());
//        }
//
//        // Valida a senha se foi enviada
//        if (dados.senha() != null && !dados.senha().isBlank() && dados.senha().length() < 6) {
//            throw new RegraDeNegocioException("A senha deve ter no mínimo 6 caracteres");
//        }
//
//        // Atualiza a foto se foi enviada
//        if (foto != null && !foto.isEmpty()) {
//            // Deleta a foto antiga do R2
//            fotoService.deletarFoto(aluno.getFotoPerfilUrl());
//
//            // Faz o upload da nova foto e atualiza a URL no banco
//            String novaChaveArquivoR2 = fotoService.uploadFoto(foto);
//            aluno.setFotoPerfilUrl(novaChaveArquivoR2);
//        }
//
//        //  Atualiza a senha (com criptografia) se foi enviada
//        if (dados.senha() != null && !dados.senha().isBlank()) {
//            aluno.setSenhaHash(passwordEncoder.encode(dados.senha()));
//        }
//
//        //  Salva e retorna a resposta
//        Usuario alunoAtualizado = userRepository.save(aluno);
//        return usuarioMapper.toResponse(alunoAtualizado, fotoService);
//    }
}