import type { ReactNode } from 'react';

export interface Coluna<T> {
  titulo: string;
  render: (item: T) => ReactNode; // como mostrar o valor dessa coluna
}

interface TableProps<T> {
  columns: Coluna<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode; // botões da última coluna
  mensagemVazia?: string;
}

// Tabela genérica: funciona com qualquer tipo que tenha "id"
export const Table = <T extends { id: number }>({ columns, data, renderActions, mensagemVazia = 'Nenhum registro encontrado.' }: TableProps<T>) => {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle">
        <thead>
          <tr>
            {columns.map((coluna) => (
              <th key={coluna.titulo} className="text-muted fw-semibold">{coluna.titulo}</th>
            ))}
            {renderActions && <th className="text-muted fw-semibold">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + 1} className="text-center text-muted py-4">{mensagemVazia}</td>
            </tr>
          )}
          {data.map((item) => (
            <tr key={item.id}>
              {columns.map((coluna) => (
                <td key={coluna.titulo}>{coluna.render(item)}</td>
              ))}
              {renderActions && <td className="text-nowrap">{renderActions(item)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
