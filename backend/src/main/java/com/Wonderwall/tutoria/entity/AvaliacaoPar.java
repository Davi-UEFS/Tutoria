package com.Wonderwall.tutoria.entity;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "avaliacao_par",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_avaliacao_sessao_avaliador_avaliado",
                columnNames = {"sessao_id", "avaliador_id", "avaliado_id"}))
@Getter
@NoArgsConstructor
public class AvaliacaoPar {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;


    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sessao_id", nullable = false)
    @Setter
    private Sessao sessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliador_id", nullable = false)
    @Setter private Usuario avaliador;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliado_id", nullable = false)
    @Setter private Usuario avaliado;

    @Column(nullable = false, precision = 4, scale = 2)
    @Setter private BigDecimal nota;

    @Column(name = "nota_retificada", precision = 4, scale = 2)
    private BigDecimal notaRetificada;

    @Column(name = "justificativa_aluno", columnDefinition = "text")
    @Setter private String justificativaAluno;

    @Column(name = "justificativa_tutor", columnDefinition = "text")
    private String justificativaTutor;

    @Column(name = "data_submissao", nullable = false, updatable = false)
    @Setter private Instant dataSubmissao;

    @Column(name = "data_atualizacao")
    @Setter private Instant dataAtualizacao;

    @Column(name = "data_retificacao")
    private Instant dataRetificacao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusAvaliacao status = StatusAvaliacao.SUBMETIDA;

    // ---------- consultas de domínio ----------
    public boolean isAutoavaliacao() {
        return avaliador.getId().equals(avaliado.getId());
    }

    public BigDecimal getNotaEfetiva() {
        return notaRetificada != null ? notaRetificada : nota;
    }

    public void retificar(BigDecimal novaNota, String justificativa, Instant agora) {
        if (!isAutoavaliacao())
            throw new RegraDeNegocioException("Só autoavaliações podem ser retificadas");
        if (status != StatusAvaliacao.SUBMETIDA)    // Depois penso se vou deixar editar uma retificação
            throw new RegraDeNegocioException("O tutor já decidiu sobre esta avaliação");
        this.notaRetificada = novaNota;
        this.justificativaTutor = justificativa;
        this.dataRetificacao = agora;
        this.status = StatusAvaliacao.RETIFICADA;
    }

    public void acatar() {
        if (!isAutoavaliacao())
            throw new RegraDeNegocioException("Só autoavaliações podem ser acatadas");
        if (status != StatusAvaliacao.SUBMETIDA)
            throw new RegraDeNegocioException("O tutor já decidiu sobre esta avaliação");
        this.status = StatusAvaliacao.ACATADA;
    }
}