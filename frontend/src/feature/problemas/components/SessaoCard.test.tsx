
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { SessaoCard } from "./SessaoCard";
import { type Sessao } from "../services/sessaoService";

const criarSessao = (overrides: Partial<Sessao> = {}): Sessao => ({
    dataPlanejada: "2026-10-09",
    status: "Concluída",
    ...overrides,
} as Sessao);

describe("SessaoCard", () => {
    it("deve renderizar o título recebido", () => {
        render(
            <SessaoCard
                sessao={criarSessao()}
                titulo="Sessão 1"
            />
        );

        expect(screen.getByText("Sessão 1")).toBeInTheDocument();
    });

    it("deve renderizar o nome do problema recebido", () => {
        render(
            <SessaoCard
                sessao={criarSessao()}
                titulo="Sessão 1"
                nomeProblema="Equações diferenciais"
            />
        );

        expect(
            screen.getByText("Equações diferenciais")
        ).toBeInTheDocument();
    });

    it("deve utilizar o nome padrão quando nomeProblema não for informado", () => {
        render(
            <SessaoCard
                sessao={criarSessao()}
                titulo="Sessão 1"
            />
        );

        expect(screen.getByText("Problema")).toBeInTheDocument();
    });

    it("deve exibir o dia e o mês da data planejada", () => {
        render(
            <SessaoCard
                sessao={criarSessao({ dataPlanejada: "2026-10-09" })}
                titulo="Sessão 1"
            />
        );

        expect(screen.getByText("09")).toBeInTheDocument();
        expect(screen.getByText(/^OUT\.?$/i)).toBeInTheDocument();
    });

    it("deve exibir o status Concluída", () => {
        render(
            <SessaoCard
                sessao={criarSessao({ status: "Concluída" })}
                titulo="Sessão 1"
            />
        );

        expect(screen.getByText("Concluída")).toBeInTheDocument();
    });

    it("deve exibir outros status sem alterá-los", () => {
        render(
            <SessaoCard
                sessao={criarSessao({ status: "Em andamento" })}
                titulo="Sessão 1"
            />
        );

        expect(screen.getByText("Em andamento")).toBeInTheDocument();
    });

    it("deve renderizar corretamente os dados juntos", () => {
        render(
            <SessaoCard
                sessao={criarSessao({
                    dataPlanejada: "2026-10-09",
                    status: "Concluída",
                })}
                titulo="Sessão 2"
                nomeProblema="Integrais"
            />
        );

        expect(screen.getByText("Sessão 2")).toBeInTheDocument();
        expect(screen.getByText("Integrais")).toBeInTheDocument();
        expect(screen.getByText("09")).toBeInTheDocument();
        expect(screen.getByText("Concluída")).toBeInTheDocument();
    });
});
