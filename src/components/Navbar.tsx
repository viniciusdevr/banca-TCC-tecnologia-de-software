import { Link } from 'react-router-dom';
import type { Usuario } from '../models/Usuario';

interface NavbarProps {
  usuario: Usuario;
  periodo: string; // ex.: 2026-2
  naoLidas: number; // quantidade de notificações não lidas
  onSair: () => void;
}

const NOMES_PERFIL = { ALUNO: 'Aluno', PROFESSOR: 'Professor', COORDENADOR: 'Coordenador' };

export const Navbar = ({ usuario, periodo, naoLidas, onSair }: NavbarProps) => {
  return (
    <nav className="navbar bg-white border-bottom px-4 py-2">
      <div className="d-flex align-items-center gap-2">
        <span className="text-muted">Período letivo</span>
        <span className="badge text-bg-light border fs-6">{periodo || '-'}</span>
      </div>
      <div className="d-flex align-items-center gap-3">
        <Link to="/notificacoes" className="position-relative text-dark fs-5" title="Notificações">
          <i className="bi bi-bell"></i>
          {naoLidas > 0 && (
            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger contador">
              {naoLidas}
            </span>
          )}
        </Link>
        <div className="text-end lh-sm d-none d-sm-block">
          <div className="fw-semibold">{usuario.nome}</div>
          <small className="text-muted">{NOMES_PERFIL[usuario.perfil]}</small>
        </div>
        <div className="avatar">{usuario.nome.replace('Prof. ', '').replace('Profa. ', '').charAt(0)}</div>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onSair} title="Sair">
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </nav>
  );
};
