import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Spinner } from '../components/Spinner';
import { authService } from '../services/authService';
import { notificacaoService } from '../services/notificacaoService';
import { formatarDataHora } from '../models/Formatacao';
import type { Notificacao, TipoNotificacao } from '../models/Notificacao';

// Ícone de cada tipo de notificação
const ICONES: Record<TipoNotificacao, string> = {
  CONVITE: 'bi-envelope text-warning',
  AGENDAMENTO: 'bi-calendar-event text-primary',
  LEMBRETE: 'bi-alarm text-secondary',
  ENVIO_ARQUIVO: 'bi-file-earmark-pdf text-danger',
  RESULTADO: 'bi-award text-success',
};

// O Layout passa essa função para atualizar o contador do sino
interface ContextoLayout {
  setNaoLidas: (quantidade: number) => void;
}

// RF17 — Notificações do usuário
export const Notificacoes = () => {
  const usuario = authService.usuarioLogado()!;
  const { setNaoLidas } = useOutletContext<ContextoLayout>();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);

  const carregar = async () => {
    try {
      const lista = await notificacaoService.listarPorUsuario(usuario.id);
      setNotificacoes(lista);
      setNaoLidas(lista.filter((n) => !n.lida).length);
    } catch {
      setErro('Erro ao carregar as notificações.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const marcarLida = async (n: Notificacao) => {
    await notificacaoService.marcarComoLida(n.id);
    await carregar();
  };

  const marcarTodas = async () => {
    for (const n of notificacoes) {
      if (!n.lida) await notificacaoService.marcarComoLida(n.id);
    }
    await carregar();
  };

  if (carregando) return <Spinner />;

  const naoLidas = notificacoes.filter((n) => !n.lida).length;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">
          Notificações {naoLidas > 0 && <Badge variant="danger">{naoLidas} não lida(s)</Badge>}
        </h2>
        {naoLidas > 0 && <Button variant="outline-primary" size="sm" onClick={marcarTodas}>Marcar todas como lidas</Button>}
      </div>
      {erro && <Alert variant="danger">{erro}</Alert>}

      <Card>
        {notificacoes.length === 0 && <p className="text-muted mb-0">Nenhuma notificação.</p>}
        <ul className="list-group list-group-flush">
          {notificacoes.map((n) => (
            <li key={n.id} className={`list-group-item px-2 d-flex justify-content-between align-items-center gap-3 ${n.lida ? '' : 'bg-primary-subtle'}`}>
              <div>
                <i className={`bi ${ICONES[n.tipo]} me-2`}></i>
                <span className={n.lida ? '' : 'fw-semibold'}>{n.mensagem}</span>
                <div><small className="text-muted">{n.tipo} · {formatarDataHora(n.enviadaEm)}</small></div>
              </div>
              {!n.lida && <Button size="sm" variant="outline-secondary" onClick={() => marcarLida(n)}>Marcar como lida</Button>}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
};
