// Endereço do JSON Server (definido no arquivo .env)
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Função genérica usada por todos os services
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) {
    throw new Error(`Erro ${resp.status} em ${path}`);
  }
  return resp.json() as Promise<T>;
}
