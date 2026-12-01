import { useEffect, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Spinner } from '../components/Spinner';
import { Table } from '../components/Table';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import { formatarData } from '../models/Formatacao';
import type { Disponibilidade } from '../models/Disponibilidade';
import type { Professor } from '../models/Professor';

// RF15 — O professor informa os intervalos em que pode participar de bancas
export const Disponibilidades = () => {
  const usuario = authService.usuarioLogado()!;
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [professor, setProfessor] = useState<Professor | null>(null);
  const [lista, setLista] = useState<Disponibilidade[]>([]);
  const [data, setData] = useState('');
  const [horaInicio, setHoraInicio] = useState('08:00');
  const [horaFim, setHoraFim] = useState('12:00');

  const carregar = async () => {
    try {
      const eu = await professorService.buscarPorUsuario(usuario.id);
      setProfessor(eu);
      if (eu) setLista(await disponibilidadeService.listarPorProfessor(eu.id));
    } catch {
      setErro('Erro ao carregar os dados. Verifique se a API está rodando.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const adicionar = async () => {
    if (!professor) return;
    const novosErros: Record<string, string> = {};
    if (!data) novosErros.data = 'Informe a data.';
    if (!horaInicio) novosErros.horaInicio = 'Informe a hora inicial.';
    if (!horaFim) novosErros.horaFim = 'Informe a hora final.';
    if (horaInicio && horaFim && horaFim <= horaInicio) novosErros.horaFim = 'A hora final deve ser depois da inicial.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    try {
      await disponibilidadeService.criar({
        professorId: professor.id,
        inicio: `${data}T${horaInicio}:00`,
        fim: `${data}T${horaFim}:00`,
      });
      setSucesso('Disponibilidade adicionada.');
      setLista(await disponibilidadeService.listarPorProfessor(professor.id));
    } catch {
      setErro('Erro ao salvar.');
    }
  };

  const excluir = async (d: Disponibilidade) => {
    if (!professor || !window.confirm('Excluir esta disponibilidade?')) return;
    try {
      await disponibilidadeService.excluir(d.id);
      setLista(await disponibilidadeService.listarPorProfessor(professor.id));
    } catch {
      setErro('Erro ao excluir.');
    }
  };

  if (carregando) return <Spinner />;

  return (
    <>
      <h2 className="fw-bold mb-0">Minha disponibilidade</h2>
      <p className="text-muted mb-4">Os alunos só verão horários de banca dentro destes intervalos.</p>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {erro && <Alert variant="danger" onClose={() => setErro('')}>{erro}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <Card title="Novo intervalo">
            <Input label="Data" name="data" type="date" value={data} onChange={setData} error={erros.data} />
            <div className="row">
              <div className="col-6">
                <Input label="Início" name="horaInicio" type="time" value={horaInicio} onChange={setHoraInicio} error={erros.horaInicio} />
              </div>
              <div className="col-6">
                <Input label="Fim" name="horaFim" type="time" value={horaFim} onChange={setHoraFim} error={erros.horaFim} />
              </div>
            </div>
            <Button className="w-100" onClick={adicionar}>Adicionar</Button>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Intervalos cadastrados">
            <Table
              data={lista}
              mensagemVazia="Nenhuma disponibilidade cadastrada."
              columns={[
                { titulo: 'Data', render: (d) => formatarData(d.inicio) },
                { titulo: 'Das', render: (d) => d.inicio.substring(11, 16) },
                { titulo: 'Até', render: (d) => d.fim.substring(11, 16) },
              ]}
              renderActions={(d) => <Button size="sm" variant="outline-danger" onClick={() => excluir(d)}>Excluir</Button>}
            />
          </Card>
        </div>
      </div>
    </>
  );
};
