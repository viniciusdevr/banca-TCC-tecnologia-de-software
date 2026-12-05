export interface Curso {
  id: number;
  nome: string;
  codigo: string;
  coordenadorId: number; // id do usuário coordenador
}

export type NovoCurso = Omit<Curso, 'id'>;
