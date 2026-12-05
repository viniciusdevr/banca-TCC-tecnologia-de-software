// Todas as rotas do sistema (o BrowserRouter fica no main.tsx)
import { Navigate, Route, Routes } from 'react-router-dom';
import { authService } from '../services/authService';
import { Layout } from '../pages/Layout';
import { Login } from '../pages/Login';
import { Cadastro } from '../pages/Cadastro';
import { PainelAluno } from '../pages/PainelAluno';
import { CadastroTcc } from '../pages/CadastroTcc';
import { EnvioPdf } from '../pages/EnvioPdf';
import { SolicitarBanca } from '../pages/SolicitarBanca';
import { ArquivosOrientandos } from '../pages/ArquivosOrientandos';
import { MinhasBancas } from '../pages/MinhasBancas';
import { AvaliacaoBanca } from '../pages/AvaliacaoBanca';
import { AgendaBancas } from '../pages/AgendaBancas';
import { Salas } from '../pages/Salas';
import { Periodos } from '../pages/Periodos';
import { Cursos } from '../pages/Cursos';
import { Alunos } from '../pages/Alunos';
import { Professores } from '../pages/Professores';

// Página inicial de acordo com o perfil logado
const Inicio = () => {
  const usuario = authService.usuarioLogado();
  if (!usuario) return <Navigate to="/login" />;
  if (usuario.perfil === 'ALUNO') return <Navigate to="/aluno" />;
  if (usuario.perfil === 'PROFESSOR') return <Navigate to="/professor/arquivos" />;
  return <Navigate to="/coordenador/bancas" />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/" element={<Inicio />} />

      <Route element={<Layout perfil="ALUNO" />}>
        <Route path="/aluno" element={<PainelAluno />} />
        <Route path="/aluno/tcc" element={<CadastroTcc />} />
        <Route path="/aluno/pdf" element={<EnvioPdf />} />
        <Route path="/aluno/banca" element={<SolicitarBanca />} />
      </Route>

      <Route element={<Layout perfil="PROFESSOR" />}>
        <Route path="/professor/arquivos" element={<ArquivosOrientandos />} />
        <Route path="/professor/bancas" element={<MinhasBancas />} />
        <Route path="/professor/bancas/:id/avaliar" element={<AvaliacaoBanca />} />
      </Route>

      <Route element={<Layout perfil="COORDENADOR" />}>
        <Route path="/coordenador/bancas" element={<AgendaBancas />} />
        <Route path="/coordenador/salas" element={<Salas />} />
        <Route path="/coordenador/periodos" element={<Periodos />} />
        <Route path="/coordenador/cursos" element={<Cursos />} />
        <Route path="/coordenador/alunos" element={<Alunos />} />
        <Route path="/coordenador/professores" element={<Professores />} />
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

