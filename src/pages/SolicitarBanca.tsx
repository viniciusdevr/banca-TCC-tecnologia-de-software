import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { buscarConflitoDeSala } from '../models/Banca';
import { agoraIso, formatarData } from '../models/Formatacao';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Banca, ModalidadeBanca } from '../models/Banca';
import type { PapelMembro } from '../models/MembroBanca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';

const OPCOES_MODALIDADE = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'REMOTA', label: 'Remota' },
  { value: 'HIBRIDA', label: 'Híbrida' },
];

// RF10 e RF11 — Solicitar agendamento de banca
export const SolicitarBanca = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [solicitada, setSolicitada] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});

  // dados vindos da API
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [arquivoAprovado, setArquivoAprovado] = useState<ArquivoTcc | null>(null);
  const [periodo, setPeriodo] = useState<PeriodoLetivo | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);

  // campos do formulário
  const [avaliador1Id, setAvaliador1Id] = useState('');
  const [avaliador2Id, setAvaliador2Id] = useState('');
  const [suplenteId, setSuplenteId] = useState('');
  const [dataHora, setDataHora] = useState(''); // formato do datetime-local: 2026-12-10T14:00
  const [modalidade, setModalidade] = useState<ModalidadeBanca>('PRESENCIAL');
  const [salaId, setSalaId] = useState('');
  const [linkRemoto, setLinkRemoto] = useState('');
  const [duracao, setDuracao] = useState('90');

  const carregar = async () => {
    try {
      const aluno = await alunoService.buscarPorUsuario(usuario.id);
      if (!aluno) return;
      const tccDoAluno = await tccService.buscarPorAluno(aluno.id);
      setTcc(tccDoAluno);
      if (!tccDoAluno) return;

      const arquivos = await arquivoService.listarPorTcc(tccDoAluno.id);
      const aprovado = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');
      setArquivoAprovado(aprovado || null);

      setPeriodo(await periodoService.buscarAtual());
      setProfessores(await professorService.listar());
      setSalas(await salaService.listar());
      setBancas(await bancaService.listar());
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

  if (carregando) return <Spinner />;

  if (!tcc) {
    return <Alert variant="warning">Cadastre seu TCC antes de solicitar a banca. <Link to="/aluno/tcc">Cadastrar</Link></Alert>;
  }

  if (solicitada) {
    return (
      <Card>
        <h4 className="text-success"><i className="bi bi-check-circle me-2"></i>Solicitação enviada!</h4>
        <p>Os avaliadores precisam aceitar o convite e a coordenação vai confirmar o agendamento.</p>
        <Link to="/aluno" className="btn btn-primary">Voltar ao início</Link>
      </Card>
    );
  }

  // RF10: só pode solicitar com o TCC APTO_BANCA
  if (tcc.status !== 'APTO_BANCA') {
    return (
      <>
        <h2 className="fw-bold mb-4">Solicitar agendamento de banca</h2>
        <Alert variant="warning">
          A banca só pode ser solicitada quando o TCC estiver <strong>APTO_BANCA</strong> (PDF de pré-banca aprovado
          pelo orientador). Status atual: <Badge>{tcc.status}</Badge>
        </Alert>
      </>
    );
  }

  const duracaoMinutos = Number(duracao);
  const precisaSala = modalidade !== 'REMOTA';
  const precisaLink = modalidade !== 'PRESENCIAL';
  const dataHoraIso = dataHora + ':00';

  const nomeOrientador = () => {
    const professor = professores.find((p) => p.id === tcc.orientadorId);
    return professor && professor.usuario ? professor.usuario.nome : '-';
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (!avaliador1Id) novosErros.avaliador1 = 'Escolha o primeiro avaliador.';
    if (!avaliador2Id) novosErros.avaliador2 = 'Escolha o segundo avaliador.';
    if (avaliador1Id && avaliador1Id === avaliador2Id) novosErros.avaliador2 = 'Os avaliadores devem ser diferentes.';
    if (suplenteId && (suplenteId === avaliador1Id || suplenteId === avaliador2Id)) {
      novosErros.suplente = 'O suplente não pode ser um dos avaliadores.';
    }

    if (!dataHora) {
      novosErros.dataHora = 'Informe a data e a hora.';
    } else if (new Date(dataHoraIso) < new Date()) {
      novosErros.dataHora = 'Escolha uma data futura.';
    } else if (periodo) {
      // a data precisa estar dentro da janela de agendamento do período
      const dia = dataHora.substring(0, 10);
      if (dia < periodo.inicioAgendamento || dia > periodo.fimAgendamento) {
        novosErros.dataHora = `A data deve estar entre ${formatarData(periodo.inicioAgendamento)} e ${formatarData(periodo.fimAgendamento)}.`;
      }
    }

    if (precisaSala && !salaId) novosErros.sala = 'Escolha a sala.';
    // RF11: não deixa marcar na mesma sala e horário de outra banca
    if (precisaSala && salaId && dataHora &&
      buscarConflitoDeSala(bancas, Number(salaId), dataHoraIso, duracaoMinutos)) {
      novosErros.sala = 'Já existe uma banca nessa sala nesse horário.';
    }
    if (precisaLink && !linkRemoto.trim()) novosErros.link = 'Informe o link da reunião.';
    if (!arquivoAprovado) novosErros.geral = 'Nenhum PDF de pré-banca aprovado foi encontrado.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const enviarSolicitacao = async () => {
    if (!validar() || !arquivoAprovado) return;
    setEnviando(true);
    try {
      const banca = await bancaService.criar({
        tccId: tcc.id,
        salaId: precisaSala ? Number(salaId) : null,
        arquivoAvaliadoId: arquivoAprovado.id,
        dataHoraInicio: dataHoraIso,
        duracaoMinutos,
        modalidade,
        linkRemoto: precisaLink ? linkRemoto.trim() : '',
        status: 'SOLICITADA',
        criadoEm: agoraIso(),
      });

      // presidente (orientador) já entra como aceito; os outros recebem convite pendente
      await membroBancaService.criar({ bancaId: banca.id, professorId: tcc.orientadorId, papel: 'PRESIDENTE', statusConvite: 'ACEITO', respondidoEm: agoraIso() });
      const convidados: { id: number; papel: PapelMembro }[] = [
        { id: Number(avaliador1Id), papel: 'AVALIADOR' },
        { id: Number(avaliador2Id), papel: 'AVALIADOR' },
      ];
      if (suplenteId) convidados.push({ id: Number(suplenteId), papel: 'SUPLENTE' });
      for (const convidado of convidados) {
        await membroBancaService.criar({ bancaId: banca.id, professorId: convidado.id, papel: convidado.papel, statusConvite: 'PENDENTE', respondidoEm: null });
      }

      await tccService.atualizar(tcc.id, { status: 'AGENDADO' });
      setSolicitada(true);
    } catch {
      setErro('Erro ao enviar a solicitação.');
    } finally {
      setEnviando(false);
    }
  };

  // opções dos selects (o orientador não aparece, ele já é o presidente)
  const opcoesProfessores = professores
    .filter((p) => p.id !== tcc.orientadorId)
    .map((p) => ({
      value: String(p.id),
      label: (p.usuario ? p.usuario.nome : '') + (p.externo ? ` (externo – ${p.instituicaoOrigem})` : ''),
    }));
  const opcoesSalas = salas.map((s) => ({ value: String(s.id), label: `${s.bloco} – ${s.nome} (${s.capacidade} lugares)` }));

  return (
    <>
      <h2 className="fw-bold mb-0">Solicitar agendamento de banca</h2>
      <p className="text-muted mb-4">
        TCC: {tcc.titulo} · PDF avaliado: {arquivoAprovado ? `v${arquivoAprovado.versao}` : '-'}
      </p>

      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {erros.geral && <Alert variant="danger">{erros.geral}</Alert>}

      <div className="row g-4">
        <div className="col-lg-6">
          <Card title="Membros da banca">
            <p>Presidente: <strong>{nomeOrientador()}</strong> (orientador)</p>
            <Select label="1º avaliador" name="avaliador1" value={avaliador1Id} options={opcoesProfessores}
              placeholder="Selecione um professor..." error={erros.avaliador1} onChange={setAvaliador1Id} />
            <Select label="2º avaliador" name="avaliador2" value={avaliador2Id} options={opcoesProfessores}
              placeholder="Selecione um professor..." error={erros.avaliador2} onChange={setAvaliador2Id} />
            <Select label="Suplente (opcional)" name="suplente" value={suplenteId} options={opcoesProfessores}
              placeholder="Nenhum" error={erros.suplente} onChange={setSuplenteId} />
          </Card>
        </div>

        <div className="col-lg-6">
          <Card title="Data e local">
            <Input label="Data e hora" name="dataHora" type="datetime-local" value={dataHora}
              onChange={setDataHora} error={erros.dataHora} />
            {periodo && (
              <small className="d-block text-muted mb-3 mt-n2">
                Janela de agendamento: {formatarData(periodo.inicioAgendamento)} a {formatarData(periodo.fimAgendamento)}
              </small>
            )}
            <Select label="Duração" name="duracao" value={duracao} onChange={setDuracao}
              options={[
                { value: '60', label: '60 minutos' },
                { value: '90', label: '90 minutos' },
                { value: '120', label: '120 minutos' },
              ]} />
            <Select label="Modalidade" name="modalidade" value={modalidade} options={OPCOES_MODALIDADE}
              onChange={(v) => setModalidade(v as ModalidadeBanca)} />
            {precisaSala && (
              <Select label="Sala" name="sala" value={salaId} options={opcoesSalas} placeholder="Selecione a sala..."
                error={erros.sala} onChange={setSalaId} />
            )}
            {precisaLink && (
              <Input label="Link da reunião" name="link" type="url" value={linkRemoto} onChange={setLinkRemoto}
                placeholder="https://meet..." error={erros.link} />
            )}

            <Button className="w-100" onClick={enviarSolicitacao} disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar solicitação'}
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
};
