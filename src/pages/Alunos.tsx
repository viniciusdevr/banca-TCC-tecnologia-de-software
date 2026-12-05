import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { alunoService } from '../services/alunoService';
import { cursoService } from '../services/cursoService';
import { usuarioService } from '../services/usuarioService';
import { tccService } from '../services/tccService';
import { agoraIso } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { Curso } from '../models/Curso';

const ALUNO_VAZIO = { nome: '', email: '', matricula: '', cursoId: '' };

// Cadastro de alunos (cada aluno também tem um usuário para fazer login)
export const Alunos = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [editando, setEditando] = useState<Aluno | null>(null);
  const [form, setForm] = useState(ALUNO_VAZIO);

  const carregar = async () => {
    try {
      setAlunos(await alunoService.listar());
      setCursos(await cursoService.listar());
    } catch {
      setErro('Erro ao carregar os alunos. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  const limpar = () => {
    setForm(ALUNO_VAZIO);
    setEditando(null);
    setErros({});
  };

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (form.nome.trim().length < 3) novosErros.nome = 'Informe o nome completo.';
    if (!form.email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    if (!form.matricula.trim()) novosErros.matricula = 'Informe a matrícula.';
    if (!form.cursoId) novosErros.cursoId = 'Selecione o curso.';
    // e-mail e matrícula não podem repetir (UK no MER)
    const outros = alunos.filter((a) => !editando || a.id !== editando.id);
    if (outros.some((a) => a.matricula === form.matricula.trim())) novosErros.matricula = 'Matrícula já cadastrada.';
    if (outros.some((a) => a.usuario && a.usuario.email === form.email.trim())) novosErros.email = 'E-mail já cadastrado.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;
    try {
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome: form.nome.trim(), email: form.email.trim() });
        await alunoService.atualizar(editando.id, { matricula: form.matricula.trim(), cursoId: Number(form.cursoId) });
        setSucesso('Aluno atualizado.');
      } else {
        // primeiro cria o usuário (senha padrão 123) e depois o aluno ligado a ele
        const usuario = await usuarioService.criar({
          nome: form.nome.trim(),
          email: form.email.trim(),
          senha: '123',
          perfil: 'ALUNO',
          ativo: true,
          criadoEm: agoraIso(),
        });
        await alunoService.criar({ usuarioId: usuario.id, matricula: form.matricula.trim(), cursoId: Number(form.cursoId) });
        setSucesso('Aluno cadastrado. A senha inicial é 123.');
      }
      limpar();
      await carregar();
    } catch {
      setErro('Erro ao salvar o aluno.');
    }
  };

  const editar = (a: Aluno) => {
    setEditando(a);
    setForm({
      nome: a.usuario ? a.usuario.nome : '',
      email: a.usuario ? a.usuario.email : '',
      matricula: a.matricula,
      cursoId: String(a.cursoId),
    });
    setErros({});
  };

  const excluir = async (a: Aluno) => {
    if (!window.confirm(`Excluir o aluno ${a.usuario ? a.usuario.nome : ''}?`)) return;
    try {
      // não deixa excluir aluno com TCC (o JSON Server apagaria o TCC junto)
      const tcc = await tccService.buscarPorAluno(a.id);
      if (tcc) {
        setErro('Este aluno já tem TCC cadastrado e não pode ser excluído.');
        return;
      }
      await alunoService.excluir(a.id);
      await usuarioService.excluir(a.usuarioId);
      setSucesso('Aluno excluído.');
      await carregar();
    } catch {
      setErro('Erro ao excluir o aluno.');
    }
  };

  if (carregando) return <Spinner />;

  const nomeCurso = (cursoId: number) => {
    const curso = cursos.find((c) => c.id === cursoId);
    return curso ? curso.nome : '-';
  };

  return (
    <>
      <h2 className="fw-bold mb-4">Alunos</h2>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}
      {cursos.length === 0 && <Alert variant="warning">Cadastre um curso antes de cadastrar alunos.</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar aluno' : 'Novo aluno'}>
            <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
              onChange={(v) => setForm({ ...form, nome: v })} />
            <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
              onChange={(v) => setForm({ ...form, email: v })} />
            <Input label="Matrícula" name="matricula" value={form.matricula} error={erros.matricula}
              onChange={(v) => setForm({ ...form, matricula: v })} />
            <Select label="Curso" name="cursoId" value={form.cursoId} error={erros.cursoId} placeholder="Selecione..."
              options={cursos.map((c) => ({ value: String(c.id), label: `${c.codigo} – ${c.nome}` }))}
              onChange={(v) => setForm({ ...form, cursoId: v })} />
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" className="w-50" onClick={limpar}>Cancelar</Button>
              <Button variant={editando ? 'warning' : 'primary'} className="w-50" onClick={salvar}>
                {editando ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Alunos cadastrados">
            <Table
              data={alunos}
              columns={[
                { titulo: 'Nome', render: (a) => (a.usuario ? a.usuario.nome : '-') },
                { titulo: 'E-mail', render: (a) => (a.usuario ? a.usuario.email : '-') },
                { titulo: 'Matrícula', render: (a) => a.matricula },
                { titulo: 'Curso', render: (a) => nomeCurso(a.cursoId) },
              ]}
              renderActions={(a) => (
                <div className="d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => editar(a)}>Editar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => excluir(a)}>Excluir</Button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
