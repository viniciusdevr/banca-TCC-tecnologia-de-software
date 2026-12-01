import { usuarioService } from './usuarioService';
import type { Usuario } from '../models/Usuario';

const CHAVE = 'bancatcc_usuario';

// RF01: login simulado — busca o usuário em /usuarios pelo e-mail e senha
export const authService = {
  entrar: async (email: string, senha: string): Promise<Usuario | null> => {
    const encontrados = await usuarioService.buscarPorEmailESenha(email, senha);
    if (encontrados.length === 0 || !encontrados[0].ativo) {
      return null;
    }
    localStorage.setItem(CHAVE, JSON.stringify(encontrados[0]));
    return encontrados[0];
  },

  usuarioLogado: (): Usuario | null => {
    const texto = localStorage.getItem(CHAVE);
    return texto ? (JSON.parse(texto) as Usuario) : null;
  },

  sair: () => {
    localStorage.removeItem(CHAVE);
  },
};
