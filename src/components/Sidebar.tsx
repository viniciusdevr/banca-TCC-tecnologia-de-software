import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';

interface ItemMenu {
  rota: string;
  texto: string;
  icone: string; // nome do ícone do bootstrap-icons
}

// Itens do menu de cada perfil
const MENUS: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    { rota: '/aluno', texto: 'Início', icone: 'house' },
    { rota: '/aluno/pdf', texto: 'Meu TCC / PDF', icone: 'file-earmark-pdf' },
    { rota: '/aluno/banca', texto: 'Solicitar banca', icone: 'calendar-event' },
  ],
  PROFESSOR: [
    { rota: '/professor/arquivos', texto: 'PDFs dos orientandos', icone: 'file-earmark-check' },
    { rota: '/professor/bancas', texto: 'Minhas bancas', icone: 'people' },
  ],
  COORDENADOR: [
    { rota: '/coordenador/bancas', texto: 'Agenda de bancas', icone: 'calendar-week' },
    { rota: '/coordenador/salas', texto: 'Salas', icone: 'door-open' },
    { rota: '/coordenador/periodos', texto: 'Períodos letivos', icone: 'calendar-range' },
    { rota: '/coordenador/cursos', texto: 'Cursos', icone: 'mortarboard' },
    { rota: '/coordenador/alunos', texto: 'Alunos', icone: 'person' },
    { rota: '/coordenador/professores', texto: 'Professores', icone: 'person-badge' },
  ],
};

interface SidebarProps {
  perfil: PerfilUsuario;
}

export const Sidebar = ({ perfil }: SidebarProps) => {
  return (
    <aside className="sidebar p-3">
      <div className="d-flex align-items-center gap-2 text-white fs-5 fw-bold mb-4 px-2">
        <i className="bi bi-mortarboard-fill"></i> BancaTCC
      </div>
      <ul className="nav flex-column gap-1">
        {MENUS[perfil].map((item) => (
          <li key={item.rota} className="nav-item">
            {/* "end" faz o item ficar ativo só na rota exata */}
            <NavLink to={item.rota} end className="nav-link d-flex align-items-center gap-2">
              <i className={`bi bi-${item.icone}`}></i> {item.texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  );
};
