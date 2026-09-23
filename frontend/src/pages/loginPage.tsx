import VerticalLogo from "../components/VerticalLogo";
import { CustomInput } from "../components/CustomInput";

export default function Page() {
    return (
        <main
            style={{
                display: "grid",
                minHeight: "100vh",
                placeItems: "center",
                padding: "10px",
                fontFamily: "Poppins, sans-serif",
            }}
        >
            <section style={{ width: "100%", textAlign: "center" , display: "flex", flexDirection: "column", alignItems: "center", gap: "10px"}}>
                <VerticalLogo className="logo" height={53} width={247} />
                <p style={{ margin: "0 0 0px", maxWidth: "250px", lineHeight: "100%"}}>Sua plataforma de aprendizado baseado em problemas.</p>
                <CustomInput variantType="email" />
                <CustomInput variantType="password" />
            </section>
        </main>
    );
}
