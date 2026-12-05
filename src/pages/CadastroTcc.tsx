import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Spinner } from '../components/Spinner';
import { TextArea } from '../components/TextArea';
import { authService } from '../services/authService';
import { alunoService } from '../services/alunoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { agoraIso } from '../models/Formatacao';
import type { Aluno } from '../models/Aluno';
import type { Professor } from '../models/Professor';
import type { Tcc } from '../models/Tcc';

// Campos do formulário (tudo texto para facilitar)
interface FormTcc {
  titulo: string;
  resumo: string;
  palavrasChave: string;
  orientadorId: string;
  coorientadorId: string;
}

// RF05 — Cadastrar TCC (se já existir, edita)
export const CadastroTcc = () => {
  const usuario = authService.usuarioLogado()!;
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [tccExistente, setTccExistente] = useState<Tcc | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [form, setForm] = useState<FormTcc>({ titulo: '', resumo: '', palavrasChave: '', orientadorId: '', coorientadorId: '' });

  const carregar = async () => {
    try {
      setProfessores(await professorService.listar());
      const alunoLogado = await alunoService.buscarPorUsuario(usuario.id);
      setAluno(alunoLogado);
      if (alunoLogado) {
        const tcc = await tccService.buscarPorAluno(alunoLogado.id);
        if (tcc) {
          setTccExistente(tcc);
          setForm({
            titulo: tcc.titulo,
            resumo: tcc.resumo,
            palavrasChave: tcc.palavrasChave,
            orientadorId: String(tcc.orientadorId),
            coorientadorId: tcc.coorientadorId ? String(tcc.coorientadorId) : '',
          });
        }
      }
    } catch {
      setErro('Erro ao carregar os dados.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (form.titulo.trim().length < 5) novosErros.titulo = 'O título deve ter pelo menos 5 caracteres.';
    if (!form.resumo.trim()) novosErros.resumo = 'Informe o resumo.';
    if (!form.palavrasChave.trim()) novosErros.palavrasChave = 'Informe as palavras-chave.';
    if (!form.orientadorId) novosErros.orientadorId = 'Selecione o orientador.';
    if (form.coorientadorId && form.coorientadorId === form.orientadorId) {
      novosErros.coorientadorId = 'O coorientador deve ser diferente do orientador.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const salvar = async () => {
    if (!validar() || !aluno) return;
    setSalvando(true);
    try {
      const dados = {
        titulo: form.titulo.trim(),
        resumo: form.resumo.trim(),
        palavrasChave: form.palavrasChave.trim(),
        orientadorId: Number(form.orientadorId),
        coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
      };
      if (tccExistente) {
        await tccService.atualizar(tccExistente.id, dados);
      } else {
        const periodo = await periodoService.buscarAtual();
        if (!periodo) {
          setErro('Nenhum período letivo cadastrado. Peça à coordenação para cadastrar o período.');
          return;
        }
        await tccService.criar({
          ...dados,
          alunoId: aluno.id,
          periodoId: periodo.id,
          status: 'EM_ANDAMENTO',
          criadoEm: agoraIso(),
        });
      }
      navigate('/aluno');
    } catch {
      setErro('Erro ao salvar o TCC.');
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) return <Spinner />;

  const opcoesProfessores = professores.map((p) => ({
    value: String(p.id),
    label: p.usuario ? p.usuario.nome : `Professor ${p.id}`,
  }));

  return (
    <>
      <h2 className="fw-bold mb-4">{tccExistente ? 'Editar TCC' : 'Cadastrar TCC'}</h2>
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row">
        <div className="col-lg-8">
          <Card>
            <Input label="Título" name="titulo" value={form.titulo} error={erros.titulo}
              onChange={(v) => setForm({ ...form, titulo: v })} />
            <TextArea label="Resumo" name="resumo" rows={4} value={form.resumo} error={erros.resumo}
              onChange={(v) => setForm({ ...form, resumo: v })} />
            <Input label="Palavras-chave" name="palavrasChave" value={form.palavrasChave} error={erros.palavrasChave}
              placeholder="Separadas por vírgula" onChange={(v) => setForm({ ...form, palavrasChave: v })} />
            <div className="row">
              <div className="col-md-6">
                <Select label="Orientador" name="orientadorId" value={form.orientadorId} error={erros.orientadorId}
                  options={opcoesProfessores} placeholder="Selecione..."
                  onChange={(v) => setForm({ ...form, orientadorId: v })} />
              </div>
              <div className="col-md-6">
                <Select label="Coorientador (opcional)" name="coorientadorId" value={form.coorientadorId}
                  error={erros.coorientadorId} options={opcoesProfessores} placeholder="Nenhum"
                  onChange={(v) => setForm({ ...form, coorientadorId: v })} />
              </div>
            </div>
            <div className="d-flex gap-2 justify-content-end">
              <Button variant="outline-secondary" onClick={() => navigate('/aluno')}>Cancelar</Button>
              <Button onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
};
