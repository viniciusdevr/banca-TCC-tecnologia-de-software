import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { bancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { avaliacaoService } from '../services/avaliacaoService';
import { alunoService } from '../services/alunoService';
import { ataService } from '../services/ataService';
import { agoraIso, formatarData, formatarDataHora, formatarNota } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { AtaBanca as Ata } from '../models/AtaBanca';
import type { Avaliacao } from '../models/Avaliacao';
import type { Banca } from '../models/Banca';
import type { Professor } from '../models/Professor';

// RF16 — Ata imprimível da banca
export const AtaBanca = () => {
  const { id } = useParams();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [banca, setBanca] = useState<Banca | null>(null);
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [ata, setAta] = useState<Ata | null>(null);

  const carregar = async () => {
    try {
      const b = await bancaService.buscarPorId(Number(id));
      setBanca(b);
      if (b.tcc) setAluno(await alunoService.buscarPorId(b.tcc.alunoId));
      setProfessores(await professorService.listar());
      setAvaliacoes(await avaliacaoService.listarPorMembros((b.membrosBanca || []).map((m) => m.id)));
      setAta(await ataService.buscarPorBanca(b.id));
    } catch {
      setErro('Banca não encontrada ou API fora do ar.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Registra a ata (se ainda não existir) e abre a janela de impressão
  const gerarEImprimir = async () => {
    if (!banca) return;
    try {
      if (!ata) {
        setAta(await ataService.criar({
          bancaId: banca.id,
          caminhoPdf: `atas/ata-banca-${banca.id}.pdf`,
          geradaEm: agoraIso(),
          assinada: false,
        }));
      }
      window.print();
    } catch {
      setErro('Erro ao gerar a ata.');
    }
  };

  if (carregando) return <Spinner />;
  if (!banca) return <Alert variant="danger">{erro || 'Banca não encontrada.'}</Alert>;

  const nomeProfessor = (professorId: number) => {
    const p = professores.find((x) => x.id === professorId);
    return p && p.usuario ? p.usuario.nome : '-';
  };
  const membros = (banca.membrosBanca || []).filter((m) => m.statusConvite !== 'RECUSADO');

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4 nao-imprimir">
        <h2 className="fw-bold mb-0">Ata da banca</h2>
        <Button onClick={gerarEImprimir} disabled={banca.status !== 'REALIZADA'}>
          <i className="bi bi-printer me-2"></i>{ata ? 'Imprimir ata' : 'Gerar e imprimir ata'}
        </Button>
      </div>
      {erro && <Alert variant="danger">{erro}</Alert>}
      {banca.status !== 'REALIZADA' && (
        <Alert variant="warning">A ata só fica completa depois que todos os membros registrarem a avaliação.</Alert>
      )}

      <Card>
        <div className="text-center mb-4">
          <h4 className="fw-bold mb-1">ATA DE DEFESA DE TRABALHO DE CONCLUSÃO DE CURSO</h4>
          <small className="text-muted">Ata nº {ata ? ata.id : '—'} {ata && `· gerada em ${formatarDataHora(ata.geradaEm)}`}</small>
        </div>

        <p>
          Aos {formatarData(banca.dataHoraInicio)}, às {banca.dataHoraInicio.substring(11, 16)}, em sessão{' '}
          {banca.modalidade.toLowerCase()}{banca.sala ? ` na sala ${banca.sala.nome} do ${banca.sala.bloco}` : ''}
          {banca.linkRemoto ? ` (link: ${banca.linkRemoto})` : ''}, reuniu-se a banca examinadora para avaliar o trabalho
          intitulado <strong>“{banca.tcc?.titulo}”</strong>, de autoria de{' '}
          <strong>{aluno && aluno.usuario ? aluno.usuario.nome : '-'}</strong>
          {aluno ? ` (matrícula ${aluno.matricula})` : ''}.
        </p>

        <Table
          data={membros}
          columns={[
            { titulo: 'Membro', render: (m) => nomeProfessor(m.professorId) },
            { titulo: 'Papel', render: (m) => m.papel },
            {
              titulo: 'Nota',
              render: (m) => {
                const a = avaliacoes.find((x) => x.membroBancaId === m.id);
                return a ? formatarNota(a.nota) : '—';
              },
            },
            {
              titulo: 'Parecer',
              render: (m) => {
                const a = avaliacoes.find((x) => x.membroBancaId === m.id);
                return <small>{a ? a.parecer + (a.exigeCorrecoes ? ' (exige correções)' : '') : '—'}</small>;
              },
            },
          ]}
        />

        <p className="fs-5">
          Nota final: <strong>{banca.notaFinal !== undefined ? formatarNota(banca.notaFinal) : '—'}</strong> ·
          Resultado: <strong>{banca.resultado || '—'}</strong>
        </p>
        {banca.prazoCorrecoes && <p>Prazo para entrega das correções: {formatarData(banca.prazoCorrecoes)}.</p>}

        <div className="row mt-5 pt-4 text-center">
          {membros.filter((m) => m.papel !== 'SUPLENTE').map((m) => (
            <div key={m.id} className="col">
              <div className="border-top border-dark mx-3 pt-2">{nomeProfessor(m.professorId)}</div>
              <small className="text-muted">{m.papel}</small>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
};
