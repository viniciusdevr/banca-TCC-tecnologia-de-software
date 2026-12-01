export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPor: number; // id do usuário que enviou
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  caminhoStorage: string;
  mimeType: string;
  tamanhoBytes: number;
  hashSha256: string;
  enviadoEm: string;
  status: StatusArquivo;
  observacao: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024; // 20 MB

// RF07: devolve a mensagem de erro, ou '' quando o arquivo é válido
export function validarArquivoPdf(arquivo: File | null): string {
  if (!arquivo) {
    return 'Selecione um arquivo PDF.';
  }
  const ehPdf = arquivo.type === 'application/pdf' && arquivo.name.toLowerCase().endsWith('.pdf');
  if (!ehPdf) {
    return 'Somente arquivos PDF são aceitos.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_PDF) {
    return 'O arquivo tem mais de 20 MB. Reduza o tamanho e tente novamente.';
  }
  return '';
}

// Ex.: 5033164 -> "4,8 MB"
export function formatarTamanho(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb.toFixed(1).replace('.', ',') + ' MB';
}
