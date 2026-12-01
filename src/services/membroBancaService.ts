import { request } from './api';
import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';

export const membroBancaService = {
  listar: () => request<MembroBanca[]>('/membrosBanca'),
  // Membros de uma banca
  // (obs.: _expand=professor não funciona porque o JSON Server procuraria a coleção "professors")
  listarPorBanca: (bancaId: number) => request<MembroBanca[]>(`/membrosBanca?bancaId=${bancaId}`),
  // Participações de um professor, com os dados da banca
  listarPorProfessor: (professorId: number) =>
    request<MembroBanca[]>(`/membrosBanca?professorId=${professorId}&_expand=banca`),
  // Todas as participações com a banca (usado para ver conflitos de agenda)
  listarComBanca: () => request<MembroBanca[]>('/membrosBanca?_expand=banca'),
  criar: (dados: NovoMembroBanca) =>
    request<MembroBanca>('/membrosBanca', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<MembroBanca>) =>
    request<MembroBanca>(`/membrosBanca/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/membrosBanca/${id}`, { method: 'DELETE' }),
};
