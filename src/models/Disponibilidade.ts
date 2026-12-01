export interface Disponibilidade {
  id: number;
  professorId: number;
  inicio: string; // ex.: 2026-11-25T08:00:00
  fim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;
