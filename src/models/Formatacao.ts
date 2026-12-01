// Funções simples de data e número usadas em várias telas

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

// Date -> "2026-11-25T10:00:00" (horário local)
export function paraIsoLocal(data: Date): string {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}` +
    `T${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}:00`;
}

// Data e hora de agora no formato acima
export function agoraIso(): string {
  return paraIsoLocal(new Date());
}

// "2026-11-25" ou "2026-11-25T10:00:00" -> "25/11/2026"
export function formatarData(valor: string): string {
  if (!valor) return '';
  const partes = valor.substring(0, 10).split('-');
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

// "2026-11-25T10:00:00" -> "25/11/2026 10:00"
export function formatarDataHora(valor: string): string {
  if (!valor) return '';
  return `${formatarData(valor)} ${valor.substring(11, 16)}`;
}

// 9.5 -> "9,50"
export function formatarNota(nota: number): string {
  return nota.toFixed(2).replace('.', ',');
}
