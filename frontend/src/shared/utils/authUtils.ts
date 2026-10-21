
export function isTokenValid(token: string | null): boolean {
    if (!token) return false;

    try {
        const parts = token.split('.');
        if (parts.length !== 3) return false;

        const payload = parts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        const decodedPayload = atob(
            payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')
        );

        const data = JSON.parse(decodedPayload);

        if (typeof data.exp !== 'number') return false;

        return data.exp > Date.now() / 1000;
    } catch {
        return false;
    }
}

export function clearAuthSession(): void {
    localStorage.removeItem('@token');
    localStorage.removeItem('@user');
}
