package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.SessaoCriterioConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SessaoCriterioConfigRepository extends JpaRepository<SessaoCriterioConfig, UUID> {
    List<SessaoCriterioConfig> findBySessao_Id(UUID sessaoId);
}
