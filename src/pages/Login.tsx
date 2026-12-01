import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { authService } from '../services/authService';

// RF01 — Login
export const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagemErro, setMensagemErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setMensagemErro('');

    // validação simples dos campos
    const novosErros: Record<string, string> = {};
    if (!email.trim()) novosErros.email = 'Informe o e-mail.';
    if (!senha.trim()) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setCarregando(true);
    try {
      const usuario = await authService.entrar(email.trim(), senha);
      if (!usuario) {
        setMensagemErro('E-mail ou senha inválidos.');
        return;
      }
      // redireciona conforme o perfil
      if (usuario.perfil === 'ALUNO') navigate('/aluno');
      else if (usuario.perfil === 'PROFESSOR') navigate('/professor');
      else navigate('/coordenador');
    } catch {
      setMensagemErro('Não foi possível conectar à API. Verifique se o "npm run api" está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <div className="col-lg-6 login-banner d-flex flex-column justify-content-center p-5">
          <div className="mx-auto" style={{ maxWidth: 460 }}>
            <h1 className="fw-bold mb-4">
              <i className="bi bi-mortarboard-fill me-2"></i>BancaTCC
            </h1>
            <p className="fs-5 mb-4">
              Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.
            </p>
            <ul className="list-unstyled lista">
              <li className="mb-2"><i className="bi bi-check-circle me-2"></i>Envio versionado do PDF</li>
              <li className="mb-2"><i className="bi bi-check-circle me-2"></i>Agendamento com checagem de conflitos</li>
              <li className="mb-2"><i className="bi bi-check-circle me-2"></i>Avaliação e ata digitais</li>
            </ul>
          </div>
        </div>

        <div className="col-lg-6 d-flex align-items-center justify-content-center p-4 bg-white">
          <form onSubmit={entrar} className="w-100" style={{ maxWidth: 380 }} noValidate>
            <h2 className="fw-bold mb-1">Entrar</h2>
            <p className="text-muted mb-4">Use seu e-mail institucional.</p>

            {mensagemErro && <Alert variant="danger">{mensagemErro}</Alert>}

            <Input label="E-mail" name="email" type="email" value={email} onChange={setEmail}
              placeholder="nome@univ.edu.br" error={erros.email} />
            <Input label="Senha" name="senha" type="password" value={senha} onChange={setSenha}
              placeholder="Sua senha" error={erros.senha} />

            <Button type="submit" className="w-100" disabled={carregando}>
              {carregando ? 'Entrando...' : 'Entrar'}
            </Button>

            <small className="d-block text-muted mt-4">
              Usuários de teste (senha 123): mariana@univ.edu.br (aluno), carlos@univ.edu.br (professor),
              helena@univ.edu.br (coordenador).
            </small>
          </form>
        </div>
      </div>
    </div>
  );
};
