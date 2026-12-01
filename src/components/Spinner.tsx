interface SpinnerProps {
  texto?: string;
}

export const Spinner = ({ texto = 'Carregando...' }: SpinnerProps) => {
  return (
    <div className="d-flex align-items-center gap-2 text-muted py-4">
      <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
      <span>{texto}</span>
    </div>
  );
};
