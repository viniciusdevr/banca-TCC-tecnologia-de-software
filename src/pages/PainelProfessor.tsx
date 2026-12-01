import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { membroBancaService } from '../services/membroBancaService';
import { formatarDataHora } from '../models/Formatacao';
import type { MembroBanca } from '../models/MembroBanca';

// RF18 — Painel do professor
export const PainelProfessor = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [pdfsPendentes, setPdfsPendentes] = useState(0);
  const [participacoes, setParticipacoes] = useState<MembroBanca[]>([]);

  const carregar = async () => {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) return;
      const tccs = await tccService.listarPorOrientador(professor.id);
      const arquivos = await arquivoService.listar();
      const idsDosTccs = tccs.map((t) => t.id);
      setPdfsPendentes(arquivos.filter((a) => a.status === 'PENDENTE' && idsDosTccs.includes(a.tccId)).length);
      setParticipacoes(await membroBancaService.listarPorProfessor(professor.id));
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

  const convitesPendentes = participacoes.filter((m) => m.statusConvite === 'PENDENTE' && m.banca?.status !== 'CANCELADA');
  const confirmadas = participacoes.filter((m) => m.statusConvite === 'ACEITO' && m.banca?.status === 'CONFIRMADA');
  const realizadas = participacoes.filter((m) => m.banca?.status === 'REALIZADA');

  return (
    <>
      <h2 className="fw-bold mb-0">Olá, {usuario.nome}</h2>
      <p className="text-muted mb-4">Veja o que precisa da sua atenção.</p>
      {erro && <Alert variant="danger">{erro}</Alert>}

      <div className="row g-4 mb-4">
        <div className="col-6 col-lg-3">
          <Card><small className="text-muted">PDFs para avaliar</small><div className="indicador">{pdfsPendentes}</div></Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card><small className="text-muted">Convites pendentes</small><div className="indicador">{convitesPendentes.length}</div></Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card><small className="text-muted">Bancas confirmadas</small><div className="indicador">{confirmadas.length}</div></Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card><small className="text-muted">Bancas realizadas</small><div className="indicador">{realizadas.length}</div></Card>
        </div>
      </div>

      <Card title="Próximas ações">
        <ul className="list-group list-group-flush">
          {pdfsPendentes > 0 && (
            <li className="list-group-item px-0">
              <i className="bi bi-file-earmark-pdf text-danger me-2"></i>
              Há {pdfsPendentes} PDF(s) de orientandos aguardando sua avaliação. <Link to="/professor/arquivos">Avaliar</Link>
            </li>
          )}
          {convitesPendentes.map((m) => (
            <li key={m.id} className="list-group-item px-0">
              <i className="bi bi-envelope text-warning me-2"></i>
              Convite como {m.papel} para a banca de {m.banca ? formatarDataHora(m.banca.dataHoraInicio) : ''}.{' '}
              <Link to="/professor/bancas">Responder</Link>
            </li>
          ))}
          {confirmadas.map((m) => (
            <li key={m.id} className="list-group-item px-0">
              <i className="bi bi-calendar-check text-primary me-2"></i>
              Banca confirmada em {m.banca ? formatarDataHora(m.banca.dataHoraInicio) : ''}.{' '}
              {m.papel !== 'SUPLENTE' && <Link to={`/professor/bancas/${m.bancaId}/avaliar`}>Registrar avaliação</Link>}
            </li>
          ))}
          {pdfsPendentes === 0 && convitesPendentes.length === 0 && confirmadas.length === 0 && (
            <li className="list-group-item px-0 text-muted">Nada pendente por enquanto.</li>
          )}
        </ul>
      </Card>
    </>
  );
};
