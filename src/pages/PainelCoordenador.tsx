import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { bancaService } from '../services/bancaService';
import { formatarDataHora } from '../models/Formatacao';
import type { Banca, StatusBanca } from '../models/Banca';

// RF18 — Painel do coordenador
export const PainelCoordenador = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [bancas, setBancas] = useState<Banca[]>([]);

  const carregar = async () => {
    try {
      setBancas(await bancaService.listarCompleto());
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  if (carregando) return <Spinner />;

  const contar = (status: StatusBanca) => bancas.filter((b) => b.status === status).length;
  const aguardando = bancas.filter((b) => b.status === 'SOLICITADA' || b.status === 'REAGENDADA');

  return (
    <>
      <h2 className="fw-bold mb-0">Olá, {usuario.nome.split(' ')[0]}</h2>
      <p className="text-muted mb-4">Resumo das bancas do período.</p>
      {erro && <Alert variant="danger">{erro}</Alert>}

      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <Card><small className="text-muted">Bancas solicitadas</small><div className="indicador text-warning">{contar('SOLICITADA')}</div></Card>
        </div>
        <div className="col-md-4">
          <Card><small className="text-muted">Bancas confirmadas</small><div className="indicador text-primary">{contar('CONFIRMADA')}</div></Card>
        </div>
        <div className="col-md-4">
          <Card><small className="text-muted">Bancas realizadas</small><div className="indicador text-success">{contar('REALIZADA')}</div></Card>
        </div>
      </div>

      <Card title="Próximas ações: bancas aguardando confirmação">
        {aguardando.length === 0 && <p className="text-muted mb-0">Nenhuma banca aguardando confirmação.</p>}
        <ul className="list-group list-group-flush">
          {aguardando.map((b) => (
            <li key={b.id} className="list-group-item px-0 d-flex justify-content-between align-items-center">
              <span>
                <Badge>{b.status}</Badge> <span className="ms-2">{b.tcc?.titulo}</span>
                <small className="text-muted ms-2">{formatarDataHora(b.dataHoraInicio)}</small>
              </span>
              <Link to="/coordenador/bancas">Abrir agenda</Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
};
