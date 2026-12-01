import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

// Cor de cada status do sistema
const CORES: Record<string, Variant> = {
  // TCC
  EM_ANDAMENTO: 'secondary',
  APTO_BANCA: 'warning',
  AGENDADO: 'info',
  APROVADO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REPROVADO: 'danger',
  CONCLUIDO: 'success',
  // Arquivo
  PENDENTE: 'warning',
  APROVADO_ORIENTADOR: 'success',
  REJEITADO: 'danger',
  PUBLICADO: 'primary',
  // Banca
  SOLICITADA: 'warning',
  CONFIRMADA: 'primary',
  REALIZADA: 'success',
  CANCELADA: 'danger',
  REAGENDADA: 'info',
  // Convite
  ACEITO: 'success',
  RECUSADO: 'danger',
  // Papel na banca
  PRESIDENTE: 'primary',
  AVALIADOR: 'secondary',
  SUPLENTE: 'light',
};

interface BadgeProps {
  children: ReactNode;
  variant?: Variant;
}

export const Badge = ({ children, variant }: BadgeProps) => {
  // Se a cor não for informada, usa a cor do status (ex.: "REJEITADO" fica vermelho)
  const cor = variant || CORES[String(children)] || 'secondary';
  return <span className={`badge text-bg-${cor} ${cor === 'light' ? 'border' : ''}`}>{children}</span>;
};
