package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Getter
@Setter
@Table(name = "papel")
public class Papel {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Ex.: coordenador, relator
    private String nome;

    // Bonificação pelo papel
    private BigDecimal notaFixa;
}