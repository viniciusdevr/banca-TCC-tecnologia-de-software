import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { authService } from '../services/authService';
import { cursoService } from '../services/cursoService';
import { alunoService } from '../services/alunoService';
import type { Curso } from '../models/Curso';

const CURSO_VAZIO = { nome: '', codigo: '' };

// Cadastro de cursos (feito pelo coordenador)
export const Cursos = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState(CURSO_VAZIO);

  const carregar = async () => {
    try {
      setCursos(await cursoService.listar());
    } catch {
      setErro('Erro ao carregar os cursos. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const limpar = () => {
    setForm(CURSO_VAZIO);
    setEditandoId(null);
    setErros({});
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome do curso.';
    if (!form.codigo.trim()) novosErros.codigo = 'Informe o código.';
    // o código não pode repetir (UK no MER)
    const repetido = cursos.some((c) => c.codigo === form.codigo.trim() && c.id !== editandoId);
    if (repetido) novosErros.codigo = 'Já existe um curso com esse código.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    try {
      if (editandoId) {
        await cursoService.atualizar(editandoId, { nome: form.nome.trim(), codigo: form.codigo.trim() });
        setSucesso('Curso atualizado.');
      } else {
        await cursoService.criar({ nome: form.nome.trim(), codigo: form.codigo.trim(), coordenadorId: usuario.id });
        setSucesso('Curso cadastrado.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar o curso.');
    }
  };

  const editar = (curso: Curso) => {
    setEditandoId(curso.id);
    setForm({ nome: curso.nome, codigo: curso.codigo });
    setErros({});
  };

  const excluir = async (curso: Curso) => {
    if (!window.confirm(`Excluir o curso ${curso.nome}?`)) return;
    try {
      // não deixa excluir curso com alunos (o JSON Server apagaria os alunos junto)
      const alunos = await alunoService.listar();
      if (alunos.some((a) => a.cursoId === curso.id)) {
        setErro('Este curso tem alunos cadastrados e não pode ser excluído.');
        return;
      }
      await cursoService.excluir(curso.id);
      setSucesso('Curso excluído.');
      await carregar();
    } catch {
      setErro('Erro ao excluir o curso.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-4">Cursos</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar curso' : 'Novo curso'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome} placeholder="Ex.: Ciência da Computação"
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="Código" name="codigo" value={form.codigo} error={erros.codigo} placeholder="Ex.: CC"
              onChange={(v) => setForm({ ...form, codigo: v })} />
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editandoId ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editandoId ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Cursos cadastrados">
            <Table
              data={cursos}
              columns={[
                { titulo: 'Código', render: (c) => <strong>{c.codigo}</strong> },
                { titulo: 'Nome', render: (c) => c.nome },
              ]}
              renderActions={(c) => (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => editar(c)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(c)}>Excluir</Button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
