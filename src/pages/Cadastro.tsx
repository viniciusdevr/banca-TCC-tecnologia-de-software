import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { cursoService } from '../services/cursoService';
import { agoraIso } from '../models/Formatacao';
import type { Curso } from '../models/Curso';
import type { Titulacao } from '../models/Professor';

const OPCOES_PERFIL = [
  { value: 'ALUNO', label: 'Aluno' },
  { value: 'PROFESSOR', label: 'Professor' },
];

const OPCOES_TITULACAO = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

// Autocadastro de aluno ou professor (acessado pela tela de login)
export const Cadastro = () => {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [cadastrado, setCadastrado] = useState(false);

  // campos comuns
  const [perfil, setPerfil] = useState('ALUNO');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  // campos do aluno
  const [matricula, setMatricula] = useState('');
  const [cursoId, setCursoId] = useState('');
  // campos do professor
  const [siape, setSiape] = useState('');
  const [titulacao, setTitulacao] = useState('MESTRE');
  const [areaAtuacao, setAreaAtuacao] = useState('');

  useEffect(() => {
    cursoService.listar().then(setCursos).catch(() => setErro('Não foi possível conectar à API.'));
  }, []);

  const validar = (): boolean => {
    const novosErros: Record<string, string> = {};
    if (nome.trim().length < 3) novosErros.nome = 'Informe o nome completo.';
    if (!email.includes('@')) novosErros.email = 'Informe um e-mail válido.';
    if (senha.length < 3) novosErros.senha = 'A senha deve ter pelo menos 3 caracteres.';
    if (perfil === 'ALUNO') {
      if (!matricula.trim()) novosErros.matricula = 'Informe a matrícula.';
      if (!cursoId) novosErros.cursoId = 'Selecione o curso.';
    } else {
      if (!siape.trim()) novosErros.siape = 'Informe o SIAPE.';
      if (!areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const cadastrar = async () => {
    setErro('');
    if (!validar()) return;
    try {
      // e-mail, matrícula e SIAPE não podem repetir
      const usuarios = await usuarioService.listar();
      if (usuarios.some((u) => u.email === email.trim())) {
        setErros({ email: 'E-mail já cadastrado.' });
        return;
      }
      if (perfil === 'ALUNO') {
        const alunos = await alunoService.listar();
        if (alunos.some((a) => a.matricula === matricula.trim())) {
          setErros({ matricula: 'Matrícula já cadastrada.' });
          return;
        }
      } else {
        const professores = await professorService.listar();
        if (professores.some((p) => p.siape === siape.trim())) {
          setErros({ siape: 'SIAPE já cadastrado.' });
          return;
        }
      }

      // primeiro cria o usuário e depois o aluno ou professor ligado a ele
      const usuario = await usuarioService.criar({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        perfil: perfil === 'ALUNO' ? 'ALUNO' : 'PROFESSOR',
        ativo: true,
        criadoEm: agoraIso(),
      });
      if (perfil === 'ALUNO') {
        await alunoService.criar({ usuarioId: usuario.id, matricula: matricula.trim(), cursoId: Number(cursoId) });
      } else {
        await professorService.criar({
          usuarioId: usuario.id,
          siape: siape.trim(),
          titulacao: titulacao as Titulacao,
          areaAtuacao: areaAtuacao.trim(),
          externo: false,
          instituicaoOrigem: '',
        });
      }
      setCadastrado(true);
    } catch {
      setErro('Erro ao fazer o cadastro. Verifique se a API está rodando.');
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <Card>
        <h2 className="fw-bold mb-3">Criar conta</h2>

        {cadastrado ? (
          <>
            <Alert variant="success">Cadastro feito! Agora entre com seu e-mail e senha.</Alert>
            <Link to="/login" className="btn btn-primary">Ir para o login</Link>
          </>
        ) : (
          <>
            {erro && <Alert variant="danger">{erro}</Alert>}

            <Select label="Eu sou" name="perfil" value={perfil} options={OPCOES_PERFIL} onChange={setPerfil} />
            <Input label="Nome completo" name="nome" value={nome} onChange={setNome} error={erros.nome} />
            <Input label="E-mail" name="email" type="email" value={email} onChange={setEmail} error={erros.email} />
            <Input label="Senha" name="senha" type="password" value={senha} onChange={setSenha} error={erros.senha} />

            {perfil === 'ALUNO' ? (
              <>
                <Input label="Matrícula" name="matricula" value={matricula} onChange={setMatricula} error={erros.matricula} />
                <Select label="Curso" name="cursoId" value={cursoId} onChange={setCursoId} error={erros.cursoId}
                  placeholder="Selecione..." options={cursos.map((c) => ({ value: String(c.id), label: c.nome }))} />
              </>
            ) : (
              <>
                <Input label="SIAPE" name="siape" value={siape} onChange={setSiape} error={erros.siape} />
                <Select label="Titulação" name="titulacao" value={titulacao} options={OPCOES_TITULACAO} onChange={setTitulacao} />
                <Input label="Área de atuação" name="areaAtuacao" value={areaAtuacao} onChange={setAreaAtuacao} error={erros.areaAtuacao} />
              </>
            )}

            <Button className="w-100 mb-3" onClick={cadastrar}>Cadastrar</Button>
            <Link to="/login">Já tenho conta</Link>
          </>
        )}
      </Card>
    </div>
  );
};
