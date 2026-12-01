import type { Sala } from './Sala';
import type { Tcc } from './Tcc';
import type { MembroBanca } from './MembroBanca';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null; // nulo quando a banca é remota
  arquivoAvaliadoId: number; // PDF enviado para a banca
  dataHoraInicio: string; // ex.: "2026-11-25T10:00:00"
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
  // preenchidos pelo JSON Server com _expand / _embed
  tcc?: Tcc;
  sala?: Sala;
  membrosBanca?: MembroBanca[];
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado' | 'tcc' | 'sala' | 'membrosBanca'>;

// Soma os minutos de duração à data de início
export function calcularFim(dataHoraInicio: string, duracaoMinutos: number): Date {
  const fim = new Date(dataHoraInicio);
  fim.setMinutes(fim.getMinutes() + duracaoMinutos);
  return fim;
}

// Dois horários se sobrepõem quando um começa antes do outro terminar
export function horariosSobrepostos(
  inicioA: string, duracaoA: number,
  inicioB: string, duracaoB: number,
): boolean {
  const comecoA = new Date(inicioA);
  const fimA = calcularFim(inicioA, duracaoA);
  const comecoB = new Date(inicioB);
  const fimB = calcularFim(inicioB, duracaoB);
  return comecoA < fimB && comecoB < fimA;
}

// RF11: procura outra banca (não cancelada) na mesma sala com horário sobreposto
export function buscarConflitoDeSala(
  bancas: Banca[],
  salaId: number,
  dataHoraInicio: string,
  duracaoMinutos: number,
  ignorarBancaId?: number,
): Banca | undefined {
  return bancas.find((b) =>
    b.id !== ignorarBancaId &&
    b.salaId === salaId &&
    b.status !== 'CANCELADA' &&
    horariosSobrepostos(b.dataHoraInicio, b.duracaoMinutos, dataHoraInicio, duracaoMinutos),
  );
}
