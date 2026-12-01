import { request } from './api';
import { agoraIso } from '../models/Formatacao';
import type { Notificacao, NovaNotificacao, TipoNotificacao } from '../models/Notificacao';

export const notificacaoService = {
  listarPorUsuario: (usuarioId: number) =>
    request<Notificacao[]>(`/notificacoes?usuarioId=${usuarioId}&_sort=enviadaEm&_order=desc`),
  criar: (dados: NovaNotificacao) =>
    request<Notificacao>('/notificacoes', { method: 'POST', body: JSON.stringify(dados) }),
  marcarComoLida: (id: number) =>
    request<Notificacao>(`/notificacoes/${id}`, { method: 'PATCH', body: JSON.stringify({ lida: true }) }),

  // Atalho para criar uma notificação nova (não lida) com a data de agora
  enviar: (usuarioId: number, tipo: TipoNotificacao, mensagem: string, bancaId: number | null = null) =>
    notificacaoService.criar({ usuarioId, tipo, mensagem, bancaId, lida: false, enviadaEm: agoraIso() }),
};
