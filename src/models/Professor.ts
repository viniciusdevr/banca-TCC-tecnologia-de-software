import type { Usuario } from './Usuario';

export type Titulacao = 'ESPECIALISTA' | 'MESTRE' | 'DOUTOR';

export interface Professor {
  id: number;
  usuarioId: number;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean; // membro externo à instituição
  instituicaoOrigem: string;
  usuario?: Usuario; // preenchido com _expand=usuario
}

export type NovoProfessor = Omit<Professor, 'id' | 'usuario'>;
