import type { Usuario } from './Usuario';

export interface Aluno {
  id: number;
  usuarioId: number;
  cursoId: number;
  matricula: string;
  usuario?: Usuario; // preenchido com _expand=usuario
}

export type NovoAluno = Omit<Aluno, 'id' | 'usuario'>;
