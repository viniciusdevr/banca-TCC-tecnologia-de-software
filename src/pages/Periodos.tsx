import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData } from '../models/Formatacao';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';

const PERIODO_VAZIO: NovoPeriodoLetivo = {
  descricao: '',
  inicioAgendamento: '',
  fimAgendamento: '',
  prazoEnvioPreBanca: '',
  prazoEnvioVersaoFinal: '',
};

// RF03 — CRUD de períodos letivos
export const Periodos = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovoPeriodoLetivo>(PERIODO_VAZIO);

  const carregar = async () => {
    try {
      setPeriodos(await periodoService.listar());
    } catch {
      setErro('Erro ao carregar os períodos. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const limpar = () => {
    setForm(PERIODO_VAZIO);
    setEditandoId(null);
    setErros({});
  };

  // As datas no formato AAAA-MM-DD podem ser comparadas como texto
  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (!form.descricao.trim()) novosErros.descricao = 'Informe a descrição (ex.: 2026-2).';
    if (!form.prazoEnvioPreBanca) novosErros.prazoEnvioPreBanca = 'Informe o prazo.';
    if (!form.inicioAgendamento) novosErros.inicioAgendamento = 'Informe a data.';
    if (!form.fimAgendamento) novosErros.fimAgendamento = 'Informe a data.';
    if (!form.prazoEnvioVersaoFinal) novosErros.prazoEnvioVersaoFinal = 'Informe o prazo.';
    if (form.inicioAgendamento && form.fimAgendamento && form.fimAgendamento < form.inicioAgendamento) {
      novosErros.fimAgendamento = 'O fim deve ser depois do início.';
    }
    if (form.fimAgendamento && form.prazoEnvioVersaoFinal && form.prazoEnvioVersaoFinal < form.fimAgendamento) {
      novosErros.prazoEnvioVersaoFinal = 'O prazo da versão final deve ser depois da janela de agendamento.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    try {
      if (editandoId) {
        await periodoService.atualizar(editandoId, form);
        setSucesso('Período atualizado.');
      } else {
        await periodoService.criar(form);
        setSucesso('Período cadastrado.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar o período.');
    }
  };

  const editar = (p: PeriodoLetivo) => {
    setEditandoId(p.id);
    setForm({
      descricao: p.descricao,
      inicioAgendamento: p.inicioAgendamento,
      fimAgendamento: p.fimAgendamento,
      prazoEnvioPreBanca: p.prazoEnvioPreBanca,
      prazoEnvioVersaoFinal: p.prazoEnvioVersaoFinal,
    });
    setErros({});
  };

  const excluir = async (p: PeriodoLetivo) => {
    if (!window.confirm(`Excluir o período ${p.descricao}?`)) return;
    try {
      // não deixa excluir período com TCCs (o JSON Server apagaria os TCCs junto)
      const tccs = await tccService.listar();
      if (tccs.some((t) => t.periodoId === p.id)) {
        setErro('Este período possui TCCs cadastrados e não pode ser excluído.');
        return;
      }
      await periodoService.excluir(p.id);
      setSucesso('Período excluído.');
      await carregar();
    } catch {
      setErro('Erro ao excluir o período.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Períodos letivos</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar período' : 'Novo período'}>
            <Input label="Descrição" name="descricao" value={form.descricao} error={erros.descricao} placeholder="2026-2"
              onChange={(v) => setForm({ ...form, descricao: v })} />
            <Input label="Prazo de envio pré-banca" name="prazoEnvioPreBanca" type="date" value={form.prazoEnvioPreBanca}
              error={erros.prazoEnvioPreBanca} onChange={(v) => setForm({ ...form, prazoEnvioPreBanca: v })} />
            <div className="row">
              <div className="col-6">
                <Input label="Início agendamento" name="inicioAgendamento" type="date" value={form.inicioAgendamento}
                  error={erros.inicioAgendamento} onChange={(v) => setForm({ ...form, inicioAgendamento: v })} />
              </div>
              <div className="col-6">
                <Input label="Fim agendamento" name="fimAgendamento" type="date" value={form.fimAgendamento}
                  error={erros.fimAgendamento} onChange={(v) => setForm({ ...form, fimAgendamento: v })} />
              </div>
            </div>
            <Input label="Prazo da versão final" name="prazoEnvioVersaoFinal" type="date" value={form.prazoEnvioVersaoFinal}
              error={erros.prazoEnvioVersaoFinal} onChange={(v) => setForm({ ...form, prazoEnvioVersaoFinal: v })} />
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editandoId ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editandoId ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Períodos cadastrados">
            <Table
              data={periodos}
              columns={[
                { titulo: 'Período', render: (p) => <strong>{p.descricao}</strong> },
                { titulo: 'Prazo pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
                { titulo: 'Janela de agendamento', render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}` },
                { titulo: 'Prazo versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
              ]}
              renderActions={(p) => (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => editar(p)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(p)}>Excluir</Button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
