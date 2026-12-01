import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { TextArea } from '../components/TextArea';
import { authService } from '../services/authService';
import { bancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { avaliacaoService } from '../services/avaliacaoService';
import { tccService } from '../services/tccService';
import { alunoService } from '../services/alunoService';
import { notificacaoService } from '../services/notificacaoService';
import { calcularNotaFinal, calcularResultado } from '../models/Avaliacao';
import { agoraIso, formatarDataHora, formatarNota, paraIsoLocal } from '../models/Formatacao';
import type { Avaliacao } from '../models/Avaliacao';
import type { Banca } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import type { Professor } from '../models/Professor';

// Membros titulares = presidente e avaliadores que não recusaram o convite
function membrosTitulares(membros: MembroBanca[]): MembroBanca[] {
  return membros.filter((m) => m.papel !== 'SUPLENTE' && m.statusConvite !== 'RECUSADO');
}

// RF13 e RF14 — Registrar avaliação e calcular o resultado
export const AvaliacaoBanca = () => {
  const { id } = useParams();
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [banca, setBanca] = useState<Banca | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [euProfessor, setEuProfessor] = useState<Professor | null>(null);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  // formulário
  const [nota, setNota] = useState('');
  const [parecer, setParecer] = useState('');
  const [exigeCorrecoes, setExigeCorrecoes] = useState(false);

  const carregar = async () => {
    try {
      const bancaCompleta = await bancaService.buscarPorId(Number(id));
      setBanca(bancaCompleta);
      setProfessores(await professorService.listar());
      setEuProfessor(await professorService.buscarPorUsuario(usuario.id));
      const membros = bancaCompleta.membrosBanca || [];
      setAvaliacoes(await avaliacaoService.listarPorMembros(membros.map((m) => m.id)));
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

  if (carregando) return <Spinner />;
  if (!banca || !euProfessor) return <Alert variant="danger">{erro || 'Banca não encontrada.'}</Alert>;

  const membros = banca.membrosBanca || [];
  const meuMembro = membros.find((m) => m.professorId === euProfessor.id);
  const minhaAvaliacao = meuMembro ? avaliacoes.find((a) => a.membroBancaId === meuMembro.id) : undefined;

  const nomeProfessor = (professorId: number) => {
    const p = professores.find((x) => x.id === professorId);
    return p && p.usuario ? p.usuario.nome : '-';
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    const valor = Number(nota.replace(',', '.'));
    if (nota.trim() === '' || isNaN(valor) || valor < 0 || valor > 10) {
      novosErros.nota = 'A nota deve ser um número de 0 a 10.';
    }
    if (parecer.trim().length < 10) novosErros.parecer = 'Escreva um parecer com pelo menos 10 caracteres.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!meuMembro || !validar()) return;
    setSalvando(true);
    try {
      await avaliacaoService.criar({
        membroBancaId: meuMembro.id,
        nota: Number(nota.replace(',', '.')),
        parecer: parecer.trim(),
        exigeCorrecoes,
        registradaEm: agoraIso(),
      });

      // RF14: quando todos os titulares avaliarem, calcula a nota final e o resultado
      const titulares = membrosTitulares(membros);
      const todas = await avaliacaoService.listarPorMembros(titulares.map((m) => m.id));
      setAvaliacoes(todas);

      if (todas.length === titulares.length) {
        const notaFinal = calcularNotaFinal(todas);
        const resultado = calcularResultado(todas);
        let prazoCorrecoes = '';
        if (resultado === 'APROVADO_COM_RESSALVAS') {
          const prazo = new Date();
          prazo.setDate(prazo.getDate() + 15); // 15 dias para as correções
          prazoCorrecoes = paraIsoLocal(prazo).substring(0, 10);
        }
        await bancaService.atualizar(banca.id, { status: 'REALIZADA', notaFinal, resultado, prazoCorrecoes });
        await tccService.atualizar(banca.tccId, { status: resultado });

        const tcc = await tccService.buscarPorId(banca.tccId);
        const aluno = await alunoService.buscarPorId(tcc.alunoId);
        await notificacaoService.enviar(aluno.usuarioId, 'RESULTADO',
          `Resultado da sua banca: ${resultado} (nota ${formatarNota(notaFinal)}).`, banca.id);

        setSucesso(`Avaliação registrada. Todos os membros avaliaram: nota final ${formatarNota(notaFinal)} — ${resultado}.`);
        setBanca(await bancaService.buscarPorId(banca.id));
      } else {
        setSucesso(`Avaliação registrada. Faltam ${titulares.length - todas.length} membro(s) avaliar.`);
      }
    } catch {
      setErro('Erro ao salvar a avaliação.');
    } finally {
      setSalvando(false);
    }
  };

  const podeAvaliar = meuMembro && meuMembro.papel !== 'SUPLENTE' && meuMembro.statusConvite === 'ACEITO' && banca.status === 'CONFIRMADA';

  return (
    <>
      <h2 className="fw-bold mb-0">Avaliação da banca</h2>
      <p className="text-muted mb-4">
        {banca.tcc?.titulo} · {formatarDataHora(banca.dataHoraInicio)} · <Badge>{banca.status}</Badge>
      </p>

      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-7">
          <Card title="Membros">
            <Table
              data={membros}
              columns={[
                { titulo: 'Papel', render: (m) => <Badge>{m.papel}</Badge> },
                { titulo: 'Professor', render: (m) => nomeProfessor(m.professorId) },
                {
                  titulo: 'Avaliação',
                  render: (m) => avaliacoes.some((a) => a.membroBancaId === m.id)
                    ? <span className="text-success"><i className="bi bi-check-circle me-1"></i>registrada</span>
                    : m.papel === 'SUPLENTE' ? <span className="text-muted">não avalia</span>
                      : <span className="text-warning"><i className="bi bi-hourglass me-1"></i>aguardando</span>,
                },
              ]}
            />
            {banca.status === 'REALIZADA' && banca.notaFinal !== undefined && (
              <div className="bg-light rounded p-3">
                Nota final: <strong>{formatarNota(banca.notaFinal)}</strong> — <Badge>{banca.resultado}</Badge>
                <Link to={`/bancas/${banca.id}/ata`} className="ms-3">Ver ata</Link>
              </div>
            )}
          </Card>
        </div>

        <div className="col-lg-5">
          <Card title="Minha avaliação">
            {minhaAvaliacao ? (
              <>
                <p className="mb-1">Nota: <strong>{formatarNota(minhaAvaliacao.nota)}</strong></p>
                <p className="mb-1">Parecer: {minhaAvaliacao.parecer}</p>
                <p className="mb-1">Exige correções: {minhaAvaliacao.exigeCorrecoes ? 'Sim' : 'Não'}</p>
                <small className="text-muted">Registrada em {formatarDataHora(minhaAvaliacao.registradaEm)}</small>
              </>
            ) : podeAvaliar ? (
              <>
                <Input label="Nota (0 a 10)" name="nota" type="number" min={0} max={10} step={0.1}
                  value={nota} onChange={setNota} error={erros.nota} />
                <TextArea label="Parecer" name="parecer" rows={4} value={parecer} onChange={setParecer} error={erros.parecer} />
                <Checkbox label="O aluno precisa fazer correções no trabalho" name="exigeCorrecoes"
                  checked={exigeCorrecoes} onChange={setExigeCorrecoes} />
                <Button className="w-100" onClick={salvar} disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Registrar avaliação'}
                </Button>
              </>
            ) : (
              <Alert variant="info">
                Só os membros titulares que aceitaram o convite podem avaliar, e apenas quando a banca está CONFIRMADA.
              </Alert>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};
