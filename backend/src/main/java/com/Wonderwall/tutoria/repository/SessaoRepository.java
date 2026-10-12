package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Sessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface SessaoRepository extends JpaRepository<Sessao, UUID> {


}
