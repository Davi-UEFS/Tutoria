
import Button from "../shared/components/ButtonComponent";
import FeatureCard from "../feature/FeatureCard";
import AppPhotoUpload from "../shared/components/AppPhotoUpload";
import { useState } from "react";
import AppScreenHeader from "../shared/components/AppScreenHeader";
import VerticalLogo from "../shared/components/VerticalLogo";
import { CustomInput } from "../shared/components/CustomInput";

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
			<section style={{ textAlign: "center" , display: "flex", flexDirection: "column", alignItems: "center", gap: "10px"}}>
				<h1>Teste de componentes</h1>
				<VerticalLogo className="logo" height={53} width={247} />
				<CustomInput variantType="email" />
				<CustomInput variantType="password" />
				<CustomInput variantType="name" />
				<CustomInput/>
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

				<AppScreenHeader title="Título da Tela"/>
				<AppPhotoUpload
					value={foto}
					onChange={(file) => setFoto(file)}
					required
				/>
			</section>
		</main>
	);
}
