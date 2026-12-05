import { request } from './api';
import type { Aluno, NovoAluno } from '../models/Aluno';

export const alunoService = {
  listar: () => request<Aluno[]>('/alunos?_expand=usuario'),
  buscarPorId: (id: number) => request<Aluno>(`/alunos/${id}?_expand=usuario`),
  // Encontra o registro de aluno do usuário logado
  buscarPorUsuario: async (usuarioId: number): Promise<Aluno | null> => {
    const lista = await request<Aluno[]>(`/alunos?usuarioId=${usuarioId}`);
    return lista.length > 0 ? lista[0] : null;
  },
  criar: (dados: NovoAluno) =>
    request<Aluno>('/alunos', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Aluno>) =>
    request<Aluno>(`/alunos/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/alunos/${id}`, { method: 'DELETE' }),
};
