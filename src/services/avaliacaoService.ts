import { request } from './api';
import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';

export const avaliacaoService = {
  listar: () => request<Avaliacao[]>('/avaliacoes'),
  // Avaliações dos membros informados (ex.: ids 4, 5 e 6)
  listarPorMembros: (membroIds: number[]) => {
    if (membroIds.length === 0) {
      return Promise.resolve([] as Avaliacao[]);
    }
    const filtro = membroIds.map((id) => `membroBancaId=${id}`).join('&');
    return request<Avaliacao[]>(`/avaliacoes?${filtro}`);
  },
  criar: (dados: NovaAvaliacao) =>
    request<Avaliacao>('/avaliacoes', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Avaliacao>) =>
    request<Avaliacao>(`/avaliacoes/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
};
