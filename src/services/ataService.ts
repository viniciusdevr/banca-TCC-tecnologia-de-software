import { request } from './api';
import type { AtaBanca, NovaAtaBanca } from '../models/AtaBanca';

export const ataService = {
  buscarPorBanca: async (bancaId: number): Promise<AtaBanca | null> => {
    const lista = await request<AtaBanca[]>(`/atas?bancaId=${bancaId}`);
    return lista.length > 0 ? lista[0] : null;
  },
  criar: (dados: NovaAtaBanca) =>
    request<AtaBanca>('/atas', { method: 'POST', body: JSON.stringify(dados) }),
};
