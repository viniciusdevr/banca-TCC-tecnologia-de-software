import { request } from './api';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';

export const periodoService = {
  listar: () => request<PeriodoLetivo[]>('/periodos'),
  buscarPorId: (id: number) => request<PeriodoLetivo>(`/periodos/${id}`),
  // Período mais recente (último cadastrado)
  buscarAtual: async (): Promise<PeriodoLetivo | null> => {
    const lista = await request<PeriodoLetivo[]>('/periodos?_sort=id&_order=desc');
    return lista.length > 0 ? lista[0] : null;
  },
  criar: (dados: NovoPeriodoLetivo) =>
    request<PeriodoLetivo>('/periodos', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<PeriodoLetivo>) =>
    request<PeriodoLetivo>(`/periodos/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/periodos/${id}`, { method: 'DELETE' }),
};
