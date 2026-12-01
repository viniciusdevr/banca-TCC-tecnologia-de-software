import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { tccService } from '../services/tccService';
import { membroBancaService } from '../services/membroBancaService';
import { agoraIso } from '../models/Formatacao';
import type { Professor, Titulacao } from '../models/Professor';

interface FormProfessor {
  nome: string;
  email: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

const PROFESSOR_VAZIO: FormProfessor = {
  nome: '', email: '', siape: '', titulacao: 'MESTRE', areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

const OPCOES_TITULACAO = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

// RF04 — CRUD de professores (cada professor também tem um usuário para fazer login)
export const Professores = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [editando, setEditando] = useState<Professor | null>(null);
  const [form, setForm] = useState<FormProfessor>(PROFESSOR_VAZIO);

  const carregar = async () => {
    try {
      setProfessores(await professorService.listar());
    } catch {
      setErro('Erro ao carregar os professores. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const limpar = () => {
    setForm(PROFESSOR_VAZIO);
    setEditando(null);
    setErros({});
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (form.nome.trim().length < 3) novosErros.nome = 'Informe o nome completo.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    if (!form.siape.trim()) novosErros.siape = 'Informe o SIAPE.';
    if (!form.areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
    if (form.externo && !form.instituicaoOrigem.trim()) novosErros.instituicaoOrigem = 'Informe a instituição de origem.';
    // e-mail e SIAPE não podem repetir (UK no MER)
    const outros = professores.filter((p) => !editando || p.id !== editando.id);
    if (outros.some((p) => p.siape === form.siape.trim())) novosErros.siape = 'Já existe um professor com esse SIAPE.';
    if (outros.some((p) => p.usuario && p.usuario.email === form.email.trim())) novosErros.email = 'E-mail já cadastrado.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    const dadosProfessor = {
      siape: form.siape.trim(),
      titulacao: form.titulacao,
      areaAtuacao: form.areaAtuacao.trim(),
      externo: form.externo,
      instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : '',
    };
    try {
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome: form.nome.trim(), email: form.email.trim() });
        await professorService.atualizar(editando.id, dadosProfessor);
        setSucesso('Professor atualizado.');
      } else {
        // primeiro cria o usuário (senha padrão 123) e depois o professor ligado a ele
        const usuario = await usuarioService.criar({
          nome: form.nome.trim(),
          email: form.email.trim(),
          senha: '123',
          perfil: 'PROFESSOR',
          ativo: true,
          criadoEm: agoraIso(),
        });
        await professorService.criar({ ...dadosProfessor, usuarioId: usuario.id });
        setSucesso('Professor cadastrado. A senha inicial é 123.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar o professor.');
    }
  };

  const editar = (p: Professor) => {
    setEditando(p);
    setForm({
      nome: p.usuario ? p.usuario.nome : '',
      email: p.usuario ? p.usuario.email : '',
      siape: p.siape,
      titulacao: p.titulacao,
      areaAtuacao: p.areaAtuacao,
      externo: p.externo,
      instituicaoOrigem: p.instituicaoOrigem,
    });
    setErros({});
  };

  const excluir = async (p: Professor) => {
    if (!window.confirm(`Excluir o professor ${p.usuario ? p.usuario.nome : ''}?`)) return;
    try {
      // não deixa excluir quem orienta TCC ou participa de banca
      const tccs = await tccService.listar();
      const membros = await membroBancaService.listar();
      const orienta = tccs.some((t) => t.orientadorId === p.id || t.coorientadorId === p.id);
      const participa = membros.some((m) => m.professorId === p.id);
      if (orienta || participa) {
        setErro('Este professor orienta TCCs ou participa de bancas e não pode ser excluído.');
        return;
      }
      await professorService.excluir(p.id);
      await usuarioService.excluir(p.usuarioId);
      setSucesso('Professor excluído.');
      await carregar();
    } catch {
      setErro('Erro ao excluir o professor.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Professores</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar professor' : 'Novo professor'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome} placeholder="Ex.: Prof. Dr. Fulano"
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
              onChange={(v) => setForm({ ...form, email: v })} />
            <div className="row">
              <div className="col-6">
                <Input label="SIAPE" name="siape" value={form.siape} error={erros.siape}
                  onChange={(v) => setForm({ ...form, siape: v })} />
              </div>
              <div className="col-6">
                <Select label="Titulação" name="titulacao" value={form.titulacao} options={OPCOES_TITULACAO}
                  onChange={(v) => setForm({ ...form, titulacao: v as Titulacao })} />
              </div>
            </div>
            <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} error={erros.areaAtuacao}
              onChange={(v) => setForm({ ...form, areaAtuacao: v })} />
            <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo}
              onChange={(v) => setForm({ ...form, externo: v })} />
            {form.externo && (
              <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem}
                error={erros.instituicaoOrigem} onChange={(v) => setForm({ ...form, instituicaoOrigem: v })} />
            )}
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editando ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editando ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Professores cadastrados">
            <Table
              data={professores}
              columns={[
                { titulo: 'Nome', render: (p) => (p.usuario ? p.usuario.nome : '-') },
                { titulo: 'SIAPE', render: (p) => p.siape },
                { titulo: 'Titulação', render: (p) => p.titulacao },
                { titulo: 'Área', render: (p) => p.areaAtuacao },
                { titulo: 'Vínculo', render: (p) => (p.externo ? <Badge variant="info">Externo – {p.instituicaoOrigem}</Badge> : <Badge variant="light">Interno</Badge>) },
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
