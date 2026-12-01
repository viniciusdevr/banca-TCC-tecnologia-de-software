import { request } from './api';
import type { Disponibilidade, NovaDisponibilidade } from '../models/Disponibilidade';

export const disponibilidadeService = {
  listar: () => request<Disponibilidade[]>('/disponibilidades'),
  listarPorProfessor: (professorId: number) =>
    request<Disponibilidade[]>(`/disponibilidades?professorId=${professorId}&_sort=inicio`),
  criar: (dados: NovaDisponibilidade) =>
    request<Disponibilidade>('/disponibilidades', { method: 'POST', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/disponibilidades/${id}`, { method: 'DELETE' }),
};
