import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileInput } from '../components/FileInput';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { TextArea } from '../components/TextArea';
import { authService } from '../services/authService';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { arquivoService, calcularHashSha256 } from '../services/arquivoService';
import { professorService } from '../services/professorService';
import { notificacaoService } from '../services/notificacaoService';
import { formatarTamanho, validarArquivoPdf } from '../models/ArquivoTcc';
import { agoraIso, formatarDataHora } from '../models/Formatacao';
import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';

const OPCOES_TIPO = [
  { value: 'PRE_BANCA', label: 'PRE_BANCA — versão para a banca' },
  { value: 'VERSAO_CORRIGIDA', label: 'VERSAO_CORRIGIDA — após as correções' },
  { value: 'VERSAO_FINAL', label: 'VERSAO_FINAL — versão definitiva' },
];

// RF06, RF07 e RF08 — Envio do PDF e histórico de versões
export const EnvioPdf = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erroArquivo, setErroArquivo] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erro, setErro] = useState('');

  const carregar = async () => {
    try {
      const aluno = await alunoService.buscarPorUsuario(usuario.id);
      if (aluno) {
        const tccDoAluno = await tccService.buscarPorAluno(aluno.id);
        setTcc(tccDoAluno);
        if (tccDoAluno) {
          setArquivos(await arquivoService.listarPorTcc(tccDoAluno.id));
        }
      }
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // RF07: valida assim que o arquivo é escolhido
  const selecionarArquivo = (novoArquivo: File | null) => {
    setSucesso('');
    setArquivo(novoArquivo);
    setErroArquivo(novoArquivo ? validarArquivoPdf(novoArquivo) : '');
  };

  const enviar = async () => {
    if (!tcc) return;
    const mensagem = validarArquivoPdf(arquivo);
    setErroArquivo(mensagem);
    if (mensagem || !arquivo) return;

    setEnviando(true);
    setErro('');
    try {
      // próxima versão = maior versão já enviada + 1
      let maiorVersao = 0;
      for (const a of arquivos) {
        if (a.versao > maiorVersao) maiorVersao = a.versao;
      }
      const versao = maiorVersao + 1;
      const hash = await calcularHashSha256(arquivo);

      await arquivoService.criar({
        tccId: tcc.id,
        enviadoPor: usuario.id,
        tipo,
        versao,
        nomeOriginal: arquivo.name,
        caminhoStorage: `uploads/tcc-${tcc.id}/v${versao}-${arquivo.name}`,
        mimeType: arquivo.type,
        tamanhoBytes: arquivo.size,
        hashSha256: hash,
        enviadoEm: agoraIso(),
        status: 'PENDENTE',
        observacao: observacao.trim(),
      });

      // avisa o orientador
      const orientador = await professorService.buscarPorId(tcc.orientadorId);
      await notificacaoService.enviar(orientador.usuarioId, 'ENVIO_ARQUIVO',
        `${usuario.nome} enviou um novo PDF (v${versao}) para sua avaliação.`);

      setSucesso(`PDF enviado com sucesso como versão v${versao}. Aguarde a avaliação do orientador.`);
      setArquivo(null);
      setObservacao('');
      setArquivos(await arquivoService.listarPorTcc(tcc.id));
    } catch {
      setErro('Erro ao enviar o arquivo.');
    } finally {
      setEnviando(false);
    }
  };

  if (carregando) return <Spinner />;

  if (!tcc) {
    return (
      <Card>
        <h5>Você ainda não cadastrou seu TCC</h5>
        <Link to="/aluno/tcc" className="btn btn-primary mt-2">Cadastrar TCC</Link>
      </Card>
    );
  }

  const ultimaAprovada = arquivos.find((a) => a.status === 'APROVADO_ORIENTADOR');

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Envio do arquivo do TCC</h2>
        <Link to="/aluno/tcc" className="btn btn-outline-primary btn-sm">Editar dados do TCC</Link>
      </div>

      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-5">
          <Card>
            <Select label="Tipo de envio" name="tipo" value={tipo} options={OPCOES_TIPO}
              onChange={(v) => setTipo(v as TipoArquivo)} />

            {/* key muda após o envio para limpar o campo de arquivo */}
            <FileInput key={arquivos.length} label="Arquivo" accept="application/pdf" onChange={selecionarArquivo}
              error={erroArquivo} ajuda="somente .pdf · máx. 20 MB" />

            {arquivo && !erroArquivo && (
              <div className="border rounded p-3 mb-3 d-flex align-items-center gap-3">
                <i className="bi bi-file-earmark-pdf-fill text-danger fs-3"></i>
                <div>
                  <div className="fw-semibold">{arquivo.name}</div>
                  <small className="text-muted">{formatarTamanho(arquivo.size)}</small>
                </div>
              </div>
            )}

            <TextArea label="Observação para o orientador" name="observacao" rows={2}
              value={observacao} onChange={setObservacao} />

            <Button className="w-100" onClick={enviar} disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar arquivo'}
            </Button>
          </Card>
        </div>

        <div className="col-lg-7">
          <Card title="Histórico de versões">
            <Table
              data={arquivos}
              mensagemVazia="Nenhuma versão enviada ainda."
              columns={[
                { titulo: 'Versão', render: (a) => `v${a.versao}` },
                { titulo: 'Tipo', render: (a) => a.tipo },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
                { titulo: 'Status', render: (a) => <Badge>{a.status}</Badge> },
              ]}
            />
            {ultimaAprovada && (
              <div className="border rounded p-2 bg-light small">
                <i className="bi bi-shield-check me-2"></i>
                Hash SHA-256 da v{ultimaAprovada.versao}: {ultimaAprovada.hashSha256.substring(0, 4)}...
                {ultimaAprovada.hashSha256.substring(ultimaAprovada.hashSha256.length - 4)} — este é o arquivo
                que será avaliado pela banca.
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};
