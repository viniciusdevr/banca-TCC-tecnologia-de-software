export interface PeriodoLetivo {
  id: number;
  descricao: string; // ex.: 2026-2
  inicioAgendamento: string; // AAAA-MM-DD
  fimAgendamento: string;
  prazoEnvioPreBanca: string;
  prazoEnvioVersaoFinal: string;
}

export type NovoPeriodoLetivo = Omit<PeriodoLetivo, 'id'>;
