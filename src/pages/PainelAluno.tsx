import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { alunoService } from '../services/alunoService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { formatarData, formatarDataHora, formatarNota } from '../models/Formatacao';
import type { Tcc } from '../models/Tcc';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Banca } from '../models/Banca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';

// Página inicial do aluno
export const PainelAluno = () => {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [banca, setBanca] = useState<Banca | null>(null);
  const [periodo, setPeriodo] = useState<PeriodoLetivo | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);

  const carregar = async () => {
    try {
      setPeriodo(await periodoService.buscarAtual());
      setProfessores(await professorService.listar());

      const aluno = await alunoService.buscarPorUsuario(usuario.id);
      if (!aluno) return;
      const tccDoAluno = await tccService.buscarPorAluno(aluno.id);
      setTcc(tccDoAluno);
      if (tccDoAluno) {
        setArquivos(await arquivoService.listarPorTcc(tccDoAluno.id));
        const bancas = await bancaService.listarPorTcc(tccDoAluno.id);
        // a banca mais recente que não foi cancelada
        const ativa = bancas.find((b) => b.status !== 'CANCELADA');
        setBanca(ativa || null);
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

  const nomeProfessor = (id: number | null) => {
    const professor = professores.find((p) => p.id === id);
    return professor && professor.usuario ? professor.usuario.nome : '-';
  };

  if (carregando) return <Spinner />;

  const primeiroNome = usuario.nome.split(' ')[0];
  const ultimoPreBanca = arquivos.find((a) => a.tipo === 'PRE_BANCA');

  return (
    <>
      <h2 className="fw-bold mb-0">Olá, {primeiroNome}</h2>
      <p className="text-muted mb-4">Acompanhe o andamento do seu TCC.</p>

      {erro && <Alert variant="danger">{erro}</Alert>}

      {!tcc && (
        <Card>
          <h5>Você ainda não cadastrou seu TCC</h5>
          <p className="text-muted">Cadastre o título, o resumo e o orientador para começar.</p>
          <Button onClick={() => navigate('/aluno/tcc')}>Cadastrar TCC</Button>
        </Card>
      )}

      {tcc && (
        <>
          <Card className="mb-4">
            <div className="d-flex justify-content-between align-items-start gap-3">
              <div>
                <small className="text-muted">Meu TCC</small>
                <h5 className="fw-bold mb-1">{tcc.titulo}</h5>
                <small className="text-muted">
                  Orientador: {nomeProfessor(tcc.orientadorId)}
                  {tcc.coorientadorId && <> · Coorientador(a): {nomeProfessor(tcc.coorientadorId)}</>}
                </small>
              </div>
              <Badge>{tcc.status}</Badge>
            </div>
          </Card>

          <div className="row g-4 mb-4">
            <div className="col-md-4">
              <Card className="h-100">
                <small className="text-muted">Prazo pré-banca</small>
                <div className="indicador">{periodo ? formatarData(periodo.prazoEnvioPreBanca) : '-'}</div>
                {ultimoPreBanca
                  ? <span className="text-success"><i className="bi bi-check-circle me-1"></i>PDF enviado (v{ultimoPreBanca.versao})</span>
                  : <Link to="/aluno/pdf">Enviar PDF</Link>}
              </Card>
            </div>
            <div className="col-md-4">
              <Card className="h-100">
                <small className="text-muted">Janela de agendamento</small>
                <div className="indicador">
                  {periodo ? `${formatarData(periodo.inicioAgendamento).substring(0, 5)} – ${formatarData(periodo.fimAgendamento).substring(0, 5)}` : '-'}
                </div>
                {tcc.status === 'APTO_BANCA' && (
                  <Button size="sm" onClick={() => navigate('/aluno/banca')}>Solicitar banca</Button>
                )}
                {banca && (
                  <div>
                    <Badge>{banca.status}</Badge>
                    <small className="ms-2">{formatarDataHora(banca.dataHoraInicio)}</small>
                  </div>
                )}
              </Card>
            </div>
            <div className="col-md-4">
              <Card className="h-100">
                <small className="text-muted">Prazo versão final</small>
                <div className="indicador">{periodo ? formatarData(periodo.prazoEnvioVersaoFinal) : '-'}</div>
                <span className="text-muted">Após a defesa</span>
              </Card>
            </div>
          </div>

          {banca && banca.status === 'REALIZADA' && banca.notaFinal !== undefined && (
            <Card title="Resultado da banca" className="mb-4">
              <p className="mb-2">
                Nota final: <strong>{formatarNota(banca.notaFinal)}</strong> — <Badge>{banca.resultado}</Badge>
              </p>
              {banca.prazoCorrecoes && <p className="mb-0">Prazo para correções: {formatarData(banca.prazoCorrecoes)}</p>}
            </Card>
          )}
        </>
      )}

    </>
  );
};
