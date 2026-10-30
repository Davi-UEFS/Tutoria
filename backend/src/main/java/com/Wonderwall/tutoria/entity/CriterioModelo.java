package com.Wonderwall.tutoria.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "criterio_modelo")
@Getter
@Setter
public class CriterioModelo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "modelo_estrutural_id", nullable = false)
    private ModeloEstrutural modeloEstrutural;

    @Column(name = "nome_criterio", nullable = false)
    private String nomeCriterio;

    @Column(name = "descricao_base", nullable = false, columnDefinition = "TEXT")
    private String descricaoBase;

    @Column(name = "peso_padrao", nullable = false, precision = 5, scale = 2)
    private BigDecimal pesoPadrao;

    @Column(nullable = false)
    private Integer ordem;

    @Column(nullable = false)
    private boolean ativo = true;

    @OneToMany(mappedBy = "criterioModelo", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("nivelOrdem ASC")
    private List<RubricaModelo> rubricas = new ArrayList<>();

    public void adicionarRubrica(RubricaModelo rubrica) {
        rubricas.add(rubrica);
        rubrica.setCriterioModelo(this);
    }
}
