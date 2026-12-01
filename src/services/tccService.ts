import { request } from './api';
import type { NovoTcc, Tcc } from '../models/Tcc';

export const tccService = {
  listar: () => request<Tcc[]>('/tccs'),
  buscarPorId: (id: number) => request<Tcc>(`/tccs/${id}`),
  // TCC do aluno (o aluno tem no máximo um TCC)
  buscarPorAluno: async (alunoId: number): Promise<Tcc | null> => {
    const lista = await request<Tcc[]>(`/tccs?alunoId=${alunoId}`);
    return lista.length > 0 ? lista[0] : null;
  },
  listarPorOrientador: (professorId: number) => request<Tcc[]>(`/tccs?orientadorId=${professorId}`),
  criar: (dados: NovoTcc) =>
    request<Tcc>('/tccs', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Tcc>) =>
    request<Tcc>(`/tccs/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/tccs/${id}`, { method: 'DELETE' }),
};
