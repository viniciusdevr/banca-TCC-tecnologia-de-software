import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import type { Sala } from '../models/Sala';

// Formulário vazio
const SALA_VAZIA = { nome: '', bloco: '', capacidade: '', possuiProjetor: false };

// RF02 — CRUD de salas
export const Salas = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salas, setSalas] = useState<Sala[]>([]);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState(SALA_VAZIA);

  const carregar = async () => {
    try {
      setSalas(await salaService.listar());
    } catch {
      setErro('Erro ao carregar as salas. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const limpar = () => {
    setForm(SALA_VAZIA);
    setEditandoId(null);
    setErros({});
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.bloco.trim()) novosErros.bloco = 'Informe o bloco.';
    if (!form.capacidade || Number(form.capacidade) <= 0) novosErros.capacidade = 'A capacidade deve ser maior que zero.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    const dados = {
      nome: form.nome.trim(),
      bloco: form.bloco.trim(),
      capacidade: Number(form.capacidade),
      possuiProjetor: form.possuiProjetor,
    };
    try {
      if (editandoId) {
        await salaService.atualizar(editandoId, dados);
        setSucesso('Sala atualizada.');
      } else {
        await salaService.criar(dados);
        setSucesso('Sala cadastrada.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar a sala.');
    }
  };

  const editar = (sala: Sala) => {
    setEditandoId(sala.id);
    setForm({ nome: sala.nome, bloco: sala.bloco, capacidade: String(sala.capacidade), possuiProjetor: sala.possuiProjetor });
    setErros({});
  };

  const excluir = async (sala: Sala) => {
    if (!window.confirm(`Excluir a sala ${sala.nome}?`)) return;
    try {
      // não deixa excluir sala usada por alguma banca
      // (o JSON Server apagaria essas bancas junto, por causa do salaId)
      const bancas = await bancaService.listar();
      const emUso = bancas.some((b) => b.salaId === sala.id);
      if (emUso) {
        setErro('Esta sala já foi usada em bancas e não pode ser excluída.');
        return;
      }
      await salaService.excluir(sala.id);
      setSucesso('Sala excluída.');
      await carregar();
    } catch {
      setErro('Erro ao excluir a sala.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Salas</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar sala' : 'Nova sala'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome} placeholder="Ex.: Sala 204"
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="Bloco" name="bloco" value={form.bloco} error={erros.bloco} placeholder="Ex.: Bloco C"
              onChange={(v) => setForm({ ...form, bloco: v })} />
            <Input label="Capacidade" name="capacidade" type="number" min={1} value={form.capacidade} error={erros.capacidade}
              onChange={(v) => setForm({ ...form, capacidade: v })} />
            <Checkbox label="Possui projetor" name="possuiProjetor" checked={form.possuiProjetor}
              onChange={(v) => setForm({ ...form, possuiProjetor: v })} />
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editandoId ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editandoId ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Salas cadastradas">
            <Table
              data={salas}
              columns={[
                { titulo: 'Nome', render: (s) => s.nome },
                { titulo: 'Bloco', render: (s) => s.bloco },
                { titulo: 'Capacidade', render: (s) => s.capacidade },
                { titulo: 'Projetor', render: (s) => (s.possuiProjetor ? 'Sim' : 'Não') },
              ]}
              renderActions={(s) => (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => editar(s)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(s)}>Excluir</Button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
