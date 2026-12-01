import { request } from './api';
import type { Banca, NovaBanca } from '../models/Banca';

export const bancaService = {
  listar: () => request<Banca[]>('/bancas'),
  // Lista com o TCC, a sala e os membros juntos (_expand e _embed do JSON Server)
  listarCompleto: () =>
    request<Banca[]>('/bancas?_expand=tcc&_expand=sala&_embed=membrosBanca&_sort=dataHoraInicio'),
  buscarPorId: (id: number) =>
    request<Banca>(`/bancas/${id}?_expand=tcc&_expand=sala&_embed=membrosBanca`),
  listarPorTcc: (tccId: number) => request<Banca[]>(`/bancas?tccId=${tccId}&_sort=id&_order=desc`),
  criar: (dados: NovaBanca) =>
    request<Banca>('/bancas', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Banca>) =>
    request<Banca>(`/bancas/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/bancas/${id}`, { method: 'DELETE' }),
};
