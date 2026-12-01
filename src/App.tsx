import { Navigate, Route, Routes } from 'react-router-dom';
import { authService } from './services/authService';
import { Layout } from './pages/Layout';
import { Login } from './pages/Login';
import { PainelAluno } from './pages/PainelAluno';
import { CadastroTcc } from './pages/CadastroTcc';
import { EnvioPdf } from './pages/EnvioPdf';
import { SolicitarBanca } from './pages/SolicitarBanca';
import { PainelProfessor } from './pages/PainelProfessor';
import { ArquivosOrientandos } from './pages/ArquivosOrientandos';
import { MinhasBancas } from './pages/MinhasBancas';
import { AvaliacaoBanca } from './pages/AvaliacaoBanca';
import { Disponibilidades } from './pages/Disponibilidades';
import { PainelCoordenador } from './pages/PainelCoordenador';
import { AgendaBancas } from './pages/AgendaBancas';
import { Salas } from './pages/Salas';
import { Periodos } from './pages/Periodos';
import { Professores } from './pages/Professores';
import { Notificacoes } from './pages/Notificacoes';
import { AtaBanca } from './pages/AtaBanca';

// Página inicial de acordo com o perfil logado
const Inicio = () => {
  const usuario = authService.usuarioLogado();
  if (!usuario) return <Navigate to="/login" />;
  if (usuario.perfil === 'ALUNO') return <Navigate to="/aluno" />;
  if (usuario.perfil === 'PROFESSOR') return <Navigate to="/professor" />;
  return <Navigate to="/coordenador" />;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Inicio />} />

      <Route element={<Layout perfil="ALUNO" />}>
        <Route path="/aluno" element={<PainelAluno />} />
        <Route path="/aluno/tcc" element={<CadastroTcc />} />
        <Route path="/aluno/pdf" element={<EnvioPdf />} />
        <Route path="/aluno/banca" element={<SolicitarBanca />} />
      </Route>

      <Route element={<Layout perfil="PROFESSOR" />}>
        <Route path="/professor" element={<PainelProfessor />} />
        <Route path="/professor/arquivos" element={<ArquivosOrientandos />} />
        <Route path="/professor/bancas" element={<MinhasBancas />} />
        <Route path="/professor/bancas/:id/avaliar" element={<AvaliacaoBanca />} />
        <Route path="/professor/disponibilidade" element={<Disponibilidades />} />
      </Route>

      <Route element={<Layout perfil="COORDENADOR" />}>
        <Route path="/coordenador" element={<PainelCoordenador />} />
        <Route path="/coordenador/bancas" element={<AgendaBancas />} />
        <Route path="/coordenador/salas" element={<Salas />} />
        <Route path="/coordenador/periodos" element={<Periodos />} />
        <Route path="/coordenador/professores" element={<Professores />} />
      </Route>

      {/* páginas usadas por todos os perfis */}
      <Route element={<Layout />}>
        <Route path="/notificacoes" element={<Notificacoes />} />
        <Route path="/bancas/:id/ata" element={<AtaBanca />} />
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;
