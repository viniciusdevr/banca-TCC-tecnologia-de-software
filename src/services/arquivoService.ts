import { request } from './api';
import type { ArquivoTcc, NovoArquivoTcc } from '../models/ArquivoTcc';

export const arquivoService = {
  listar: () => request<ArquivoTcc[]>('/arquivos'),
  // Versões de um TCC, da mais nova para a mais antiga
  listarPorTcc: (tccId: number) => request<ArquivoTcc[]>(`/arquivos?tccId=${tccId}&_sort=versao&_order=desc`),
  buscarPorId: (id: number) => request<ArquivoTcc>(`/arquivos/${id}`),
  criar: (dados: NovoArquivoTcc) =>
    request<ArquivoTcc>('/arquivos', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<ArquivoTcc>) =>
    request<ArquivoTcc>(`/arquivos/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/arquivos/${id}`, { method: 'DELETE' }),
};

// Calcula o hash SHA-256 do arquivo no navegador (o JSON Server só guarda os metadados)
export async function calcularHashSha256(arquivo: File): Promise<string> {
  const conteudo = await arquivo.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', conteudo);
  const bytes = Array.from(new Uint8Array(hash));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}
