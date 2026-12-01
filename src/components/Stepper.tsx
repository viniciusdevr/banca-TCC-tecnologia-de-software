interface StepperProps {
  etapas: string[];
  atual: number; // índice da etapa atual (começa em 0)
}

// Linha de etapas do painel do aluno (concluída = verde, atual = azul)
export const Stepper = ({ etapas, atual }: StepperProps) => {
  return (
    <div className="row text-center g-3">
      {etapas.map((etapa, indice) => {
        let classe = 'etapa-futura';
        if (indice < atual) classe = 'etapa-concluida';
        if (indice === atual) classe = 'etapa-atual';
        return (
          <div key={etapa} className="col">
            <div className={`etapa-circulo mx-auto mb-2 ${classe}`}>
              {indice < atual ? <i className="bi bi-check-lg"></i> : indice + 1}
            </div>
            <div className={indice === atual ? 'fw-semibold' : indice > atual ? 'text-muted' : ''}>{etapa}</div>
          </div>
        );
      })}
    </div>
  );
};
