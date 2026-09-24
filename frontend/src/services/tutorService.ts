const API_URL = "http://localhost:8080";

export interface Tutor{
    id: string;
    nome: string;
    email: string;
    matricula: string;
    ativo: boolean;
    fotoPerfilUrl?: string; // só a listagem devolve; o cadastro não
}

export interface NovoTutor {
    matricula: string;
    nome: string;
    email: string;
}

export interface Pagina<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

// Função Auxiliar para tratamento de erro da resposta HTTP
async function extrairMensagemErro(resposta: Response): Promise<string> {
    try {
        const dadosErro = await resposta.json();

        // 1. Caso seja erro de Regra de Negócio (409) ou Not Found (404) do GlobalExceptionHandler
        if (typeof dadosErro.erro === 'string' && dadosErro.erro.trim() !== '') {
            return dadosErro.erro;
        }

        // 2. Erros de validação do DTO (HTTP 400): procura mensagens específicas dos campos primeiro
        // Ignora chaves reservadas do Spring para não pegar o "Bad Request" genérico antes do campo
        const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
        for (const chave of Object.keys(dadosErro)) {
            if (!chavesReservadas.includes(chave)) {
                const valor = dadosErro[chave];
                if (typeof valor === 'string' && valor.trim() !== '') {
                    return valor;
                }
            }
        }

        // 3. Fallback: Erro padrão do Spring Boot/Security ({ "message": "..." } ou { "error": "..." })
        if (typeof dadosErro.message === 'string' && dadosErro.message.trim() !== '') {
            return dadosErro.message;
        }
        if (typeof dadosErro.error === 'string' && dadosErro.error.trim() !== '') {
            return dadosErro.error;
        }

        // Se o JSON não contiver nenhuma string válida
        return `Erro na requisição (Status ${resposta.status})`;
    } catch {
        // Se a resposta não for um JSON válido
        return `Erro na requisição (Status ${resposta.status}).`;
    }
}

export async function listarTutores(nome?: string): Promise<Pagina<Tutor>> {
    const url = new URL(`${API_URL}/api/usuarios/tutores`);

    if (nome && nome.trim() !== '') {
        url.searchParams.append('nome', nome.trim());
    }

    const resposta = await fetch(url.toString());

    if (!resposta.ok) {
        const mensagem = await extrairMensagemErro(resposta);
        throw new Error(mensagem);
    }

    return resposta.json();
}

export async function cadastrarTutor(dados: NovoTutor): Promise<Tutor> {
    const resposta = await fetch(`${API_URL}/api/usuarios/tutores`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(dados),
    });

    if (!resposta.ok) {
        const mensagem = await extrairMensagemErro(resposta);
        throw new Error(mensagem);
    }

    return resposta.json();
}

export async function excluirTutor(id: string): Promise<void> {
    const resposta = await fetch(`${API_URL}/api/usuarios/${id}`, {
        method: 'DELETE',
    });

    if (!resposta.ok) {
        const mensagem = await extrairMensagemErro(resposta);
        throw new Error(mensagem);
    }
}