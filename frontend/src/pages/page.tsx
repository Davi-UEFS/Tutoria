import AppTextField from "../components/common/AppTextField";
import Button from "../components/ButtonComponent";
import FeatureCard from "../feature/FeatureCard";
import AppPhotoUpload from "../components/common/AppPhotoUpload";
import { useState } from "react";

export default function Page() {
	const [foto, setFoto] = useState<File | null>(null);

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

				<AppTextField
					label="Nome Completo"
					placeholder="Ex: Rafael Silva Santos"
				/>
				<AppPhotoUpload
					value={foto}
					onChange={(file) => setFoto(file)}
					required
				/>
			</section>
		</main>
	);
}
