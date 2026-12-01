import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { bancaService } from '../services/bancaService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { notificacaoService } from '../services/notificacaoService';
import { buscarConflitoDeSala } from '../models/Banca';
import { formatarDataHora } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { Banca, StatusBanca } from '../models/Banca';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { TipoNotificacao } from '../models/Notificacao';

const OPCOES_STATUS = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA', 'REALIZADA', 'CANCELADA'].map((s) => ({ value: s, label: s }));

// RF12 — Agenda de bancas (confirmar, reagendar e cancelar)
export const AgendaBancas = () => {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [filtro, setFiltro] = useState('');
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  // modal de reagendamento
  const [reagendando, setReagendando] = useState<Banca | null>(null);
  const [novaDataHora, setNovaDataHora] = useState('');
  const [novaSalaId, setNovaSalaId] = useState('');
  const [errosModal, setErrosModal] = useState<Record<string, string>>({});

  const carregar = async () => {
    try {
      setBancas(await bancaService.listarCompleto());
      setAlunos(await alunoService.listar());
      setProfessores(await professorService.listar());
      setSalas(await salaService.listar());
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const nomeAluno = (b: Banca) => {
    const aluno = alunos.find((a) => b.tcc && a.id === b.tcc.alunoId);
    return aluno && aluno.usuario ? aluno.usuario.nome : '-';
  };

  const nomeProfessor = (id: number) => {
    const p = professores.find((x) => x.id === id);
    return p && p.usuario ? p.usuario.nome : '-';
  };

  // Envia a mesma notificação para o aluno e para todos os membros da banca
  const notificarEnvolvidos = async (b: Banca, tipo: TipoNotificacao, mensagem: string) => {
    const aluno = alunos.find((a) => b.tcc && a.id === b.tcc.alunoId);
    if (aluno) await notificacaoService.enviar(aluno.usuarioId, tipo, mensagem, b.id);
    for (const membro of b.membrosBanca || []) {
      const p = professores.find((x) => x.id === membro.professorId);
      if (p) await notificacaoService.enviar(p.usuarioId, tipo, mensagem, b.id);
    }
  };

  const mudarStatus = async (b: Banca, status: StatusBanca) => {
    try {
      await bancaService.atualizar(b.id, { status });
      if (status === 'CONFIRMADA') {
        await notificarEnvolvidos(b, 'AGENDAMENTO', `Banca confirmada para ${formatarDataHora(b.dataHoraInicio)}.`);
        setSucesso('Banca confirmada.');
      }
      if (status === 'CANCELADA') {
        // o aluno pode solicitar outra banca
        await tccService.atualizar(b.tccId, { status: 'APTO_BANCA' });
        await notificarEnvolvidos(b, 'AGENDAMENTO', `A banca de ${formatarDataHora(b.dataHoraInicio)} foi cancelada pela coordenação.`);
        setSucesso('Banca cancelada.');
      }
      await carregar();
    } catch {
      setErro('Erro ao atualizar a banca.');
    }
  };

  const cancelar = (b: Banca) => {
    if (window.confirm(`Cancelar a banca de ${nomeAluno(b)}?`)) {
      mudarStatus(b, 'CANCELADA');
    }
  };

  const abrirReagendamento = (b: Banca) => {
    setReagendando(b);
    setNovaDataHora(b.dataHoraInicio.substring(0, 16)); // formato do datetime-local
    setNovaSalaId(b.salaId ? String(b.salaId) : '');
    setErrosModal({});
  };

  const salvarReagendamento = async () => {
    if (!reagendando) return;
    const novosErros: Record<string, string> = {};
    if (!novaDataHora) novosErros.dataHora = 'Informe a nova data e hora.';
    const precisaSala = reagendando.modalidade !== 'REMOTA';
    if (precisaSala && !novaSalaId) novosErros.sala = 'Escolha a sala.';
    const dataHoraIso = novaDataHora + ':00';
    // RF11: não deixa marcar na mesma sala e horário de outra banca
    if (precisaSala && novaSalaId && novaDataHora &&
      buscarConflitoDeSala(bancas, Number(novaSalaId), dataHoraIso, reagendando.duracaoMinutos, reagendando.id)) {
      novosErros.sala = 'Já existe uma banca nessa sala nesse horário.';
    }
    setErrosModal(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    try {
      await bancaService.atualizar(reagendando.id, {
        dataHoraInicio: dataHoraIso,
        salaId: precisaSala ? Number(novaSalaId) : null,
        status: 'REAGENDADA',
      });
      await notificarEnvolvidos(reagendando, 'AGENDAMENTO', `Banca reagendada para ${formatarDataHora(dataHoraIso)}.`);
      setSucesso('Banca reagendada. Confirme-a quando estiver tudo certo.');
      setReagendando(null);
      await carregar();
    } catch {
      setErro('Erro ao reagendar.');
    }
  };

  if (carregando) return <Spinner />;

  const bancasFiltradas = filtro ? bancas.filter((b) => b.status === filtro) : bancas;

  return (
    <>
      <h2 className="fw-bold mb-4">Agenda de bancas</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <Card>
        <div className="row">
          <div className="col-md-4">
            <Select label="Filtrar por status" name="filtro" value={filtro} onChange={setFiltro}
              options={OPCOES_STATUS} placeholder="Todos" />
          </div>
        </div>
        <Table
          data={bancasFiltradas}
          mensagemVazia="Nenhuma banca com esse status."
          columns={[
            { titulo: 'Data/hora', render: (b) => formatarDataHora(b.dataHoraInicio) },
            { titulo: 'Aluno(a)', render: (b) => nomeAluno(b) },
            { titulo: 'TCC', render: (b) => <small>{b.tcc?.titulo}</small> },
            {
              titulo: 'Local',
              render: (b) => (
                <small>
                  {b.sala ? `${b.sala.bloco} – ${b.sala.nome}` : 'Remota'}<br />
                  <span className="text-muted">{b.modalidade}</span>
                </small>
              ),
            },
            {
              titulo: 'Membros',
              render: (b) => (
                <small>
                  {(b.membrosBanca || []).map((m) => (
                    <div key={m.id}>{m.papel.charAt(0)}: {nomeProfessor(m.professorId)} ({m.statusConvite.toLowerCase()})</div>
                  ))}
                </small>
              ),
            },
            { titulo: 'Status', render: (b) => <Badge>{b.status}</Badge> },
          ]}
          renderActions={(b) => (
            <div className="d-flex flex-column gap-1">
              {(b.status === 'SOLICITADA' || b.status === 'REAGENDADA') && (
                <Button size="sm" variant="success" onClick={() => mudarStatus(b, 'CONFIRMADA')}>Confirmar</Button>
              )}
              {b.status !== 'REALIZADA' && b.status !== 'CANCELADA' && (
                <>
                  <Button size="sm" variant="outline-primary" onClick={() => abrirReagendamento(b)}>Reagendar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => cancelar(b)}>Cancelar</Button>
                </>
              )}
              {b.status === 'REALIZADA' && (
                <Button size="sm" variant="outline-secondary" onClick={() => navigate(`/bancas/${b.id}/ata`)}>Ata</Button>
              )}
            </div>
          )}
        />
      </Card>

      <Modal
        show={reagendando !== null}
        title="Reagendar banca"
        onClose={() => setReagendando(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setReagendando(null)}>Fechar</Button>
            <Button onClick={salvarReagendamento}>Salvar</Button>
          </>
        }
      >
        <Input label="Nova data e hora" name="novaDataHora" type="datetime-local" value={novaDataHora}
          onChange={setNovaDataHora} error={errosModal.dataHora} />
        {reagendando && reagendando.modalidade !== 'REMOTA' && (
          <Select label="Sala" name="novaSala" value={novaSalaId} onChange={setNovaSalaId} error={errosModal.sala}
            placeholder="Selecione..." options={salas.map((s) => ({ value: String(s.id), label: `${s.bloco} – ${s.nome}` }))} />
        )}
      </Modal>
    </>
  );
};
