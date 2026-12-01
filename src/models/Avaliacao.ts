import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number; // 0 a 10
  parecer: string;
  exigeCorrecoes: boolean; // marcado quando o membro exige correções (RF14)
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

// RF14: média das notas dos membros titulares
export function calcularNotaFinal(avaliacoes: Avaliacao[]): number {
  if (avaliacoes.length === 0) {
    return 0;
  }
  let soma = 0;
  for (const avaliacao of avaliacoes) {
    soma += avaliacao.nota;
  }
  const media = soma / avaliacoes.length;
  return Math.round(media * 100) / 100; // arredonda para duas casas
}

// RF14: REPROVADO se média < 6; APROVADO_COM_RESSALVAS se alguém exigiu correções; senão APROVADO
export function calcularResultado(avaliacoes: Avaliacao[]): ResultadoBanca {
  const media = calcularNotaFinal(avaliacoes);
  if (media < 6) {
    return 'REPROVADO';
  }
  const alguemExigiuCorrecoes = avaliacoes.some((a) => a.exigeCorrecoes);
  if (alguemExigiuCorrecoes) {
    return 'APROVADO_COM_RESSALVAS';
  }
  return 'APROVADO';
}
