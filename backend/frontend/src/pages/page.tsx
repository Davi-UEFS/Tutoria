import Button from "../components/ButtonComponent";
import FeatureCard from "../feature/FeatureCard";

export default function Page() {
	return (
		<main
			style={{
				display: "grid",
				minHeight: "100vh",
				placeItems: "center",
				padding: "2rem",
				fontFamily: "Arial, sans-serif",
			}}
		>
			<section style={{ textAlign: "center" }}>
				<h1>Teste de componentes</h1>
				<Button onClick={() => alert("Botão clicado!")}>Testar botão</Button>
				<FeatureCard
					icon={<span role="img" aria-label="Feature">🚀</span>}
					title="Nova Funcionalidade"
					description="Descrição da nova funcionalidade."
					color="primary"
				/>
				<FeatureCard
					icon={<span role="img" aria-label="Feature">🔥</span>}
					title="Funcionalidade Quente"
					description="Descrição da funcionalidade."
					color="secondary"
				/>
			</section>
		</main>
	);
}
