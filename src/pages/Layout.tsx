import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { authService } from '../services/authService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import type { PerfilUsuario } from '../models/Usuario';

interface LayoutProps {
  perfil?: PerfilUsuario; // se informado, só esse perfil pode abrir as páginas
}

// Página "moldura": barra lateral + barra superior + a página da rota (Outlet)
export const Layout = ({ perfil }: LayoutProps) => {
  const usuario = authService.usuarioLogado();
  const navigate = useNavigate();
  const location = useLocation();
  const [periodo, setPeriodo] = useState('');
  const [naoLidas, setNaoLidas] = useState(0);

  // Atualiza o período e o contador de notificações sempre que muda de página
  useEffect(() => {
    if (!usuario) return;
    periodoService.buscarAtual().then((p) => setPeriodo(p ? p.descricao : ''));
    notificacaoService.listarPorUsuario(usuario.id).then((lista) => {
      setNaoLidas(lista.filter((n) => !n.lida).length);
    });
  }, [location.pathname, usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!usuario) {
    return <Navigate to="/login" />;
  }
  if (perfil && usuario.perfil !== perfil) {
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
        <Navbar usuario={usuario} periodo={periodo} naoLidas={naoLidas} onSair={sair} />
        <main className="container-fluid p-4">
          {/* a página de notificações usa essa função para zerar o contador */}
          <Outlet context={{ setNaoLidas }} />
        </main>
      </div>
    </div>
  );
};
