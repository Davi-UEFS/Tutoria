package com.Wonderwall.tutoria.config;

import com.Wonderwall.tutoria.entity.Papel;
import com.Wonderwall.tutoria.repository.PapelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
@Profile({"dev", "api", "e2e"})
public class PapelDataInitializer implements CommandLineRunner {

    private final PapelRepository papelRepository;

    public PapelDataInitializer(PapelRepository papelRepository) {
        this.papelRepository = papelRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Set<String> papeisExistentes = papelRepository.findAll().stream()
                .map(Papel::getNome)
                .collect(Collectors.toSet());

        List<Papel> papeisPadrao = List.of(
                criarPapel("Coordenador(a)"),
                criarPapel("Secretário(a) de Mesa"),
                criarPapel("Secretário(a) de Quadro")
        );
        List<Papel> papeisAusentes = papeisPadrao.stream()
                .filter(papel -> !papeisExistentes.contains(papel.getNome()))
                .toList();

        if (!papeisAusentes.isEmpty()) {
            papelRepository.saveAll(papeisAusentes);
        }
    }

    private Papel criarPapel(String nome) {
        Papel papel = new Papel();
        papel.setNome(nome);
        papel.setNotaFixa(BigDecimal.ZERO);
        return papel;
    }
}
