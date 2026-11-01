package com.Wonderwall.tutoria.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "modelo_estrutural")
@Getter
@Setter
public class ModeloEstrutural {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String nome;

    @Column(name = "codigo_disciplina", nullable = false, unique = true)
    private String codigoDisciplina;

    @OneToMany(mappedBy = "modeloEstrutural", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem ASC")
    private List<CriterioModelo> criterios = new ArrayList<>();

    @Column(nullable = false)
    private Boolean ativo = true;

    public void adicionarCriterio(CriterioModelo criterio) {
        criterios.add(criterio);
        criterio.setModeloEstrutural(this);
    }

}
