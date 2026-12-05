import { useEffect, useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { authService } from '../services/authService';
import { periodoService } from '../services/periodoService';
import type { PerfilUsuario } from '../models/Usuario';

interface LayoutProps {
  perfil: PerfilUsuario; // só esse perfil pode abrir as páginas
}

// Página "moldura": barra lateral + barra superior + a página da rota (Outlet)
export const Layout = ({ perfil }: LayoutProps) => {
  const usuario = authService.usuarioLogado();
  const navigate = useNavigate();
  const [periodo, setPeriodo] = useState('');

  useEffect(() => {
    periodoService.buscarAtual().then((p) => setPeriodo(p ? p.descricao : ''));
  }, []);

  if (!usuario) {
    return <Navigate to="/login" />;
  }
  if (usuario.perfil !== perfil) {
    return <Navigate to="/" />;
  }

  const sair = () => {
    authService.sair();
    navigate('/login');
  };

  return (
    <div className="layout">
      <Sidebar perfil={usuario.perfil} />
      <div className="conteudo">
        <Navbar usuario={usuario} periodo={periodo} onSair={sair} />
        <main className="container-fluid p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
