import { request } from './api';
import type { NovoUsuario, PerfilUsuario, Usuario } from '../models/Usuario';

export const usuarioService = {
  listar: () => request<Usuario[]>('/usuarios'),
  listarPorPerfil: (perfil: PerfilUsuario) => request<Usuario[]>(`/usuarios?perfil=${perfil}`),
  buscarPorId: (id: number) => request<Usuario>(`/usuarios/${id}`),
  buscarPorEmailESenha: (email: string, senha: string) =>
    request<Usuario[]>(`/usuarios?email=${encodeURIComponent(email)}&senha=${encodeURIComponent(senha)}`),
  criar: (dados: NovoUsuario) =>
    request<Usuario>('/usuarios', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Usuario>) =>
    request<Usuario>(`/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/usuarios/${id}`, { method: 'DELETE' }),
};
