package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "nota_final_problema",
        uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_nota_final_problema",
                columnNames = {"problema_id", "aluno_id"})
})
public class NotaFinalProblema {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "problema_id", nullable = false)
    private Problema problema;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Usuario aluno;

    @Column(name = "nota_final", precision = 4, scale = 2, nullable = false)
    private BigDecimal notaFinal;

    @Column(name = "comentario_feedback", columnDefinition = "TEXT")
    private String comentarioFeedback;

    @CreationTimestamp
    @Column(name = "data_registro", nullable = false, updatable = false)
    private LocalDateTime dataRegistro;
}
