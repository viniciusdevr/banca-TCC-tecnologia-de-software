import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { membroBancaService } from '../services/membroBancaService';
import { tccService } from '../services/tccService';
import { alunoService } from '../services/alunoService';
import { notificacaoService } from '../services/notificacaoService';
import { agoraIso, formatarDataHora } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { MembroBanca, StatusConvite } from '../models/MembroBanca';
import type { Tcc } from '../models/Tcc';

// Bancas em que o professor participa: responder convites e ir para a avaliação
export const MinhasBancas = () => {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [participacoes, setParticipacoes] = useState<MembroBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);

  const carregar = async () => {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) return;
      const lista = await membroBancaService.listarPorProfessor(professor.id);
      // mais recentes primeiro
      lista.sort((a, b) => (b.banca?.dataHoraInicio || '').localeCompare(a.banca?.dataHoraInicio || ''));
      setParticipacoes(lista);
      setTccs(await tccService.listar());
      setAlunos(await alunoService.listar());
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

  const tccDaBanca = (m: MembroBanca) => tccs.find((t) => m.banca && t.id === m.banca.tccId);

  const nomeDoAluno = (m: MembroBanca) => {
    const tcc = tccDaBanca(m);
    const aluno = alunos.find((a) => tcc && a.id === tcc.alunoId);
    return aluno && aluno.usuario ? aluno.usuario.nome : '-';
  };

  const responderConvite = async (m: MembroBanca, resposta: StatusConvite) => {
    try {
      await membroBancaService.atualizar(m.id, { statusConvite: resposta, respondidoEm: agoraIso() });
      // avisa o aluno
      const tcc = tccDaBanca(m);
      const aluno = alunos.find((a) => tcc && a.id === tcc.alunoId);
      if (aluno) {
        const texto = resposta === 'ACEITO' ? 'aceitou' : 'recusou';
        await notificacaoService.enviar(aluno.usuarioId, 'CONVITE', `${usuario.nome} ${texto} o convite para a sua banca.`, m.bancaId);
      }
      setSucesso(resposta === 'ACEITO' ? 'Convite aceito.' : 'Convite recusado.');
      await carregar();
    } catch {
      setErro('Erro ao responder o convite.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Minhas bancas</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <Card>
        <Table
          data={participacoes}
          mensagemVazia="Você ainda não participa de nenhuma banca."
          columns={[
            { titulo: 'Data', render: (m) => (m.banca ? formatarDataHora(m.banca.dataHoraInicio) : '-') },
            { titulo: 'Aluno(a)', render: (m) => nomeDoAluno(m) },
            { titulo: 'TCC', render: (m) => <small>{tccDaBanca(m)?.titulo}</small> },
            { titulo: 'Papel', render: (m) => <Badge>{m.papel}</Badge> },
            { titulo: 'Convite', render: (m) => <Badge>{m.statusConvite}</Badge> },
            { titulo: 'Banca', render: (m) => <Badge>{m.banca?.status}</Badge> },
          ]}
          renderActions={(m) => {
            const status = m.banca?.status;
            if (m.statusConvite === 'PENDENTE' && status !== 'CANCELADA' && status !== 'REALIZADA') {
              return (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="success" onClick={() => responderConvite(m, 'ACEITO')}>Aceitar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => responderConvite(m, 'RECUSADO')}>Recusar</Button>
                </div>
              );
            }
            if (m.statusConvite === 'ACEITO' && m.papel !== 'SUPLENTE' && status === 'CONFIRMADA') {
              return <Button size="sm" onClick={() => navigate(`/professor/bancas/${m.bancaId}/avaliar`)}>Avaliar</Button>;
            }
            if (status === 'REALIZADA') {
              return <Button size="sm" variant="outline-primary" onClick={() => navigate(`/bancas/${m.bancaId}/ata`)}>Ver ata</Button>;
            }
            return <span className="text-muted small">—</span>;
          }}
        />
      </Card>
    </>
  );
};
