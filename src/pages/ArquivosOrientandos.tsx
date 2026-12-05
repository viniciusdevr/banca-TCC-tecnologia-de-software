import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { arquivoService } from '../services/arquivoService';
import { alunoService } from '../services/alunoService';
import { formatarTamanho } from '../models/ArquivoTcc';
import { formatarDataHora } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { ArquivoTcc, StatusArquivo } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';

// RF08 e RF09 — O orientador vê as versões e aprova ou rejeita
export const ArquivosOrientandos = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);

  const carregar = async () => {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) return;
      setTccs(await tccService.listarPorOrientador(professor.id));
      setArquivos(await arquivoService.listar());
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

  // Aprova ou rejeita uma versão do PDF
  const avaliar = async (arquivo: ArquivoTcc, status: StatusArquivo) => {
    const tcc = tccs.find((t) => t.id === arquivo.tccId);
    if (!tcc) return;
    try {
      await arquivoService.atualizar(arquivo.id, { status });
      if (status === 'APROVADO_ORIENTADOR') {
        // RF09: aprovar uma versão PRE_BANCA deixa o TCC apto para a banca
        if (arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
          await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
        }
        // aprovar a versão final conclui o TCC
        if (arquivo.tipo === 'VERSAO_FINAL') {
          await tccService.atualizar(tcc.id, { status: 'CONCLUIDO' });
        }
        setSucesso(`Versão v${arquivo.versao} aprovada.`);
      } else {
        setSucesso(`Versão v${arquivo.versao} rejeitada.`);
      }
      await carregar();
    } catch {
      setErro('Erro ao atualizar o arquivo.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">PDFs dos orientandos</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {tccs.length === 0 && <Alert variant="info">Você não orienta nenhum TCC.</Alert>}

      {tccs.map((tcc) => {
        const aluno = alunos.find((a) => a.id === tcc.alunoId);
        const versoes = arquivos
          .filter((a) => a.tccId === tcc.id)
          .sort((a, b) => b.versao - a.versao);
        return (
          <Card key={tcc.id} className="mb-4">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <div>
                <h5 className="fw-semibold mb-0">{tcc.titulo}</h5>
                <small className="text-muted">Aluno(a): {aluno && aluno.usuario ? aluno.usuario.nome : '-'}</small>
              </div>
              <Badge>{tcc.status}</Badge>
            </div>
            <Table
              data={versoes}
              mensagemVazia="Nenhuma versão enviada."
              columns={[
                { titulo: 'Versão', render: (a) => `v${a.versao}` },
                { titulo: 'Tipo', render: (a) => a.tipo },
                { titulo: 'Arquivo', render: (a) => a.nomeOriginal },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
                { titulo: 'Observação do aluno', render: (a) => <small>{a.observacao || '-'}</small> },
                { titulo: 'Status', render: (a) => <Badge>{a.status}</Badge> },
              ]}
              renderActions={(a) => a.status === 'PENDENTE' ? (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="success" onClick={() => avaliar(a, 'APROVADO_ORIENTADOR')}>Aprovar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => avaliar(a, 'REJEITADO')}>Rejeitar</Button>
                </div>
              ) : <span className="text-muted small">—</span>}
            />
          </Card>
        );
      })}
    </>
  );
};
