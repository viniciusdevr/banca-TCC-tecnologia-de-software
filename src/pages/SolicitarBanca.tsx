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
import { disponibilidadeService } from '../services/disponibilidadeService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { notificacaoService } from '../services/notificacaoService';
import { usuarioService } from '../services/usuarioService';
import { buscarConflitoDeSala, calcularFim, horariosSobrepostos } from '../models/Banca';
import { agoraIso, formatarData, paraIsoLocal } from '../models/Formatacao';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Banca, ModalidadeBanca } from '../models/Banca';
import type { Disponibilidade } from '../models/Disponibilidade';
import type { MembroBanca, PapelMembro } from '../models/MembroBanca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';

const HORARIOS = ['08:00', '10:00', '14:00'];
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MODALIDADES: ModalidadeBanca[] = ['PRESENCIAL', 'REMOTA', 'HIBRIDA'];
const NOMES_MODALIDADE = { PRESENCIAL: 'Presencial', REMOTA: 'Remota', HIBRIDA: 'Híbrida' };

// Lista os dias úteis (seg a sex) da janela de agendamento
function diasDaJanela(periodo: PeriodoLetivo): Date[] {
  const dias: Date[] = [];
  const dia = new Date(periodo.inicioAgendamento + 'T00:00:00');
  const fim = new Date(periodo.fimAgendamento + 'T00:00:00');
  while (dia <= fim) {
    if (dia.getDay() !== 0 && dia.getDay() !== 6) {
      dias.push(new Date(dia));
    }
    dia.setDate(dia.getDate() + 1);
  }
  return dias;
}

// RF10, RF11 e RF15 — Solicitar agendamento de banca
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
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([]);
  const [participacoes, setParticipacoes] = useState<MembroBanca[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);

  // campos do formulário
  const [avaliador1Id, setAvaliador1Id] = useState('');
  const [avaliador2Id, setAvaliador2Id] = useState('');
  const [suplenteId, setSuplenteId] = useState('');
  const [dataHora, setDataHora] = useState('');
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
      setDisponibilidades(await disponibilidadeService.listar());
      setParticipacoes(await membroBancaService.listarComBanca());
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
        <p>Os membros receberam o convite e a coordenação vai confirmar o agendamento.</p>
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

  const nomeProfessor = (id: number) => {
    const professor = professores.find((p) => p.id === id);
    return professor && professor.usuario ? professor.usuario.nome : '-';
  };

  // professores escolhidos (presidente = orientador)
  const membrosEscolhidos: number[] = [tcc.orientadorId];
  if (avaliador1Id) membrosEscolhidos.push(Number(avaliador1Id));
  if (avaliador2Id) membrosEscolhidos.push(Number(avaliador2Id));
  if (suplenteId) membrosEscolhidos.push(Number(suplenteId));

  // RF15: o professor está livre se tem disponibilidade cadastrada e não está em outra banca no horário
  const professorLivre = (professorId: number, inicio: string): boolean => {
    const fim = calcularFim(inicio, duracaoMinutos);
    const temDisponibilidade = disponibilidades.some((d) =>
      d.professorId === professorId &&
      new Date(d.inicio) <= new Date(inicio) &&
      new Date(d.fim) >= fim,
    );
    const temOutraBanca = participacoes.some((m) =>
      m.professorId === professorId &&
      m.statusConvite !== 'RECUSADO' &&
      m.banca !== undefined &&
      m.banca.status !== 'CANCELADA' &&
      horariosSobrepostos(m.banca.dataHoraInicio, m.banca.duracaoMinutos, inicio, duracaoMinutos),
    );
    return temDisponibilidade && !temOutraBanca;
  };

  const horarioLivre = (inicio: string): boolean => {
    if (new Date(inicio) < new Date()) return false; // horário que já passou
    return membrosEscolhidos.every((id) => professorLivre(id, inicio));
  };

  // RF11: conflito de sala no horário escolhido
  const conflitoSala = precisaSala && salaId && dataHora
    ? buscarConflitoDeSala(bancas, Number(salaId), dataHora, duracaoMinutos)
    : undefined;

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (!avaliador1Id) novosErros.avaliador1 = 'Escolha o primeiro avaliador.';
    if (!avaliador2Id) novosErros.avaliador2 = 'Escolha o segundo avaliador.';
    if (avaliador1Id && avaliador1Id === avaliador2Id) novosErros.avaliador2 = 'Os avaliadores devem ser diferentes.';
    if (suplenteId && (suplenteId === avaliador1Id || suplenteId === avaliador2Id)) {
      novosErros.suplente = 'O suplente não pode ser um dos avaliadores.';
    }
    if (!dataHora) novosErros.dataHora = 'Escolha um horário livre na grade.';
    else if (!horarioLivre(dataHora)) novosErros.dataHora = 'Algum membro não está disponível nesse horário.';
    if (precisaSala && !salaId) novosErros.sala = 'Escolha a sala.';
    if (conflitoSala) novosErros.sala = 'Já existe uma banca nessa sala nesse horário.';
    if (precisaLink && !linkRemoto.trim()) novosErros.link = 'Informe o link da reunião.';
    if (!arquivoAprovado) novosErros.geral = 'Nenhum PDF de pré-banca aprovado foi encontrado.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const enviarSolicitacao = async () => {
    if (!validar() || !arquivoAprovado) return;
    setEnviando(true);
    try {
      // RF11: confere a sala de novo, com os dados mais recentes da API
      if (precisaSala) {
        const bancasAtuais = await bancaService.listar();
        if (buscarConflitoDeSala(bancasAtuais, Number(salaId), dataHora, duracaoMinutos)) {
          setErros({ sala: 'Essa sala acabou de ser reservada para outra banca nesse horário.' });
          setBancas(bancasAtuais);
          return;
        }
      }

      const banca = await bancaService.criar({
        tccId: tcc.id,
        salaId: precisaSala ? Number(salaId) : null,
        arquivoAvaliadoId: arquivoAprovado.id,
        dataHoraInicio: dataHora,
        duracaoMinutos,
        modalidade,
        linkRemoto: precisaLink ? linkRemoto.trim() : '',
        status: 'SOLICITADA',
        criadoEm: agoraIso(),
      });

      // membros: presidente (orientador) já entra como aceito
      await membroBancaService.criar({ bancaId: banca.id, professorId: tcc.orientadorId, papel: 'PRESIDENTE', statusConvite: 'ACEITO', respondidoEm: agoraIso() });
      const convidados: { id: number; papel: PapelMembro }[] = [
        { id: Number(avaliador1Id), papel: 'AVALIADOR' },
        { id: Number(avaliador2Id), papel: 'AVALIADOR' },
      ];
      if (suplenteId) convidados.push({ id: Number(suplenteId), papel: 'SUPLENTE' });

      const dataTexto = `${formatarData(dataHora)} às ${dataHora.substring(11, 16)}`;
      for (const convidado of convidados) {
        await membroBancaService.criar({ bancaId: banca.id, professorId: convidado.id, papel: convidado.papel, statusConvite: 'PENDENTE', respondidoEm: null });
        const professor = professores.find((p) => p.id === convidado.id);
        if (professor) {
          await notificacaoService.enviar(professor.usuarioId, 'CONVITE',
            `Você foi convidado(a) como ${convidado.papel} da banca de ${usuario.nome} em ${dataTexto}.`, banca.id);
        }
      }

      await tccService.atualizar(tcc.id, { status: 'AGENDADO' });

      // avisa a coordenação
      const coordenadores = await usuarioService.listarPorPerfil('COORDENADOR');
      for (const coordenador of coordenadores) {
        await notificacaoService.enviar(coordenador.id, 'AGENDAMENTO',
          `${usuario.nome} solicitou banca para ${dataTexto}. Aguardando confirmação.`, banca.id);
      }

      setSolicitada(true);
    } catch {
      setErro('Erro ao enviar a solicitação.');
    } finally {
      setEnviando(false);
    }
  };

  // opções dos selects
  const opcoesProfessores = professores
    .filter((p) => p.id !== tcc.orientadorId)
    .map((p) => ({
      value: String(p.id),
      label: (p.usuario ? p.usuario.nome : '') + (p.externo ? ` (externo – ${p.instituicaoOrigem})` : ''),
    }));
  const opcoesSalas = salas.map((s) => ({
    value: String(s.id),
    label: `${s.bloco} – ${s.nome} (${s.capacidade} lugares${s.possuiProjetor ? ', projetor' : ''})`,
  }));
  const salaEscolhida = salas.find((s) => String(s.id) === salaId);
  const dias = periodo ? diasDaJanela(periodo) : [];

  return (
    <>
      <h2 className="fw-bold mb-0">Solicitar agendamento de banca</h2>
      <p className="text-muted mb-4">
        TCC: {tcc.titulo} · PDF avaliado: {arquivoAprovado ? `v${arquivoAprovado.versao}` : '-'}
      </p>

      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {erros.geral && <Alert variant="danger">{erros.geral}</Alert>}

      <div className="row g-4">
        <div className="col-xl-8">
          <Card title="1. Membros da banca">
            <div className="row align-items-center border-bottom py-2 g-2">
              <div className="col-md-3"><Badge>PRESIDENTE</Badge></div>
              <div className="col-md-6">{nomeProfessor(tcc.orientadorId)} (orientador)</div>
              <div className="col-md-3 text-success"><i className="bi bi-check-circle me-1"></i>aceito</div>
            </div>
            <div className="row align-items-center border-bottom pt-3 g-2">
              <div className="col-md-3"><Badge>AVALIADOR</Badge></div>
              <div className="col-md-6">
                <Select label="" name="avaliador1" value={avaliador1Id} options={opcoesProfessores}
                  placeholder="Selecione um professor..." error={erros.avaliador1}
                  onChange={(v) => { setAvaliador1Id(v); setDataHora(''); }} />
              </div>
              <div className="col-md-3 text-warning mb-3"><i className="bi bi-hourglass me-1"></i>convite pendente</div>
            </div>
            <div className="row align-items-center border-bottom pt-3 g-2">
              <div className="col-md-3"><Badge>AVALIADOR</Badge></div>
              <div className="col-md-6">
                <Select label="" name="avaliador2" value={avaliador2Id} options={opcoesProfessores}
                  placeholder="Selecione um professor..." error={erros.avaliador2}
                  onChange={(v) => { setAvaliador2Id(v); setDataHora(''); }} />
              </div>
              <div className="col-md-3 text-warning mb-3"><i className="bi bi-hourglass me-1"></i>convite pendente</div>
            </div>
            <div className="row align-items-center pt-3 g-2">
              <div className="col-md-3"><Badge>SUPLENTE</Badge></div>
              <div className="col-md-6">
                <Select label="" name="suplente" value={suplenteId} options={opcoesProfessores}
                  placeholder="Selecione um professor..." error={erros.suplente}
                  onChange={(v) => { setSuplenteId(v); setDataHora(''); }} />
              </div>
              <div className="col-md-3 text-muted mb-3">opcional</div>
            </div>

            <h5 className="fw-semibold mt-3 mb-3">2. Horários com todos os membros disponíveis</h5>
            {erros.dataHora && <div className="text-danger small mb-2">{erros.dataHora}</div>}
            <div className="row g-2">
              {dias.map((dia) => {
                const dataIso = paraIsoLocal(dia).substring(0, 10);
                return (
                  <div key={dataIso} className="col-6 col-md-3">
                    <div className="text-center fw-semibold mb-2">
                      {DIAS_CURTOS[dia.getDay()]} {formatarData(dataIso).substring(0, 5)}
                    </div>
                    {HORARIOS.map((hora) => {
                      const inicio = `${dataIso}T${hora}:00`;
                      const livre = horarioLivre(inicio);
                      return (
                        <button
                          key={hora}
                          type="button"
                          className={`horario mb-2 ${dataHora === inicio ? 'selecionado' : ''}`}
                          disabled={!livre}
                          onClick={() => setDataHora(inicio)}
                        >
                          {hora}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <small className="text-muted">
              <span className="badge text-bg-success bg-opacity-25 text-success me-1">livre</span> todos disponíveis ·
              <span className="badge text-bg-light border ms-2 me-1">indisponível</span> conflito de agenda
            </small>
          </Card>
        </div>

        <div className="col-xl-4">
          <Card title="3. Local e modalidade">
            <div className="btn-group w-100 mb-3">
              {MODALIDADES.map((m) => (
                <Button key={m} variant={modalidade === m ? 'primary' : 'outline-primary'} onClick={() => setModalidade(m)}>
                  {NOMES_MODALIDADE[m]}
                </Button>
              ))}
            </div>

            {precisaSala && (
              <>
                <Select label="Sala" name="sala" value={salaId} options={opcoesSalas} placeholder="Selecione a sala..."
                  error={erros.sala} onChange={setSalaId} />
                {salaId && dataHora && !conflitoSala && (
                  <div className="text-success small mb-3 mt-n2">
                    <i className="bi bi-check-circle me-1"></i>
                    Sala livre em {formatarData(dataHora).substring(0, 5)} às {dataHora.substring(11, 16)}
                  </div>
                )}
                {conflitoSala && !erros.sala && (
                  <div className="text-danger small mb-3 mt-n2">
                    <i className="bi bi-x-circle me-1"></i>Sala ocupada por outra banca nesse horário
                  </div>
                )}
              </>
            )}

            {precisaLink && (
              <Input label="Link da reunião" name="link" type="url" value={linkRemoto} onChange={setLinkRemoto}
                placeholder="https://meet..." error={erros.link} />
            )}

            <Select label="Duração" name="duracao" value={duracao} onChange={(v) => { setDuracao(v); setDataHora(''); }}
              options={[
                { value: '60', label: '60 minutos' },
                { value: '90', label: '90 minutos' },
                { value: '120', label: '120 minutos' },
              ]} />

            <div className="bg-light rounded p-3 mb-3">
              <div className="fw-semibold">Resumo</div>
              {dataHora ? (
                <div>
                  {DIAS_LONGOS[new Date(dataHora).getDay()]}, {formatarData(dataHora)} · {dataHora.substring(11, 16)}–
                  {paraIsoLocal(calcularFim(dataHora, duracaoMinutos)).substring(11, 16)}
                </div>
              ) : (
                <div className="text-muted">Escolha um horário</div>
              )}
              <div>
                {precisaSala && salaEscolhida ? `${salaEscolhida.bloco} – ${salaEscolhida.nome} · ` : ''}
                {NOMES_MODALIDADE[modalidade]}
              </div>
              <div>3 membros{suplenteId ? ' + 1 suplente' : ''}</div>
            </div>

            <Button className="w-100" onClick={enviarSolicitacao} disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar solicitação'}
            </Button>
            <small className="d-block text-center text-muted mt-2">Os membros receberão um convite por notificação.</small>
          </Card>
        </div>
      </div>
    </>
  );
};
