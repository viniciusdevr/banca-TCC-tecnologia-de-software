import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  accept: string;
  onChange: (arquivo: File | null) => void;
  error?: string;
  ajuda?: string; // texto pequeno abaixo do campo
}

export const FileInput = ({ label, accept, onChange, error, ajuda }: FileInputProps) => {
  const aoSelecionar = (e: ChangeEvent<HTMLInputElement>) => {
    const arquivos = e.target.files;
    onChange(arquivos && arquivos.length > 0 ? arquivos[0] : null);
  };

  return (
    <div className="mb-3">
      <label htmlFor="arquivo" className="form-label">{label}</label>
      <div className={`area-upload ${error ? 'border-danger' : ''}`}>
        <i className="bi bi-cloud-arrow-up fs-1 text-primary"></i>
        <div className="fw-semibold">Selecione o PDF</div>
        {ajuda && <small className="text-muted d-block mb-2">{ajuda}</small>}
        <input
          id="arquivo"
          type="file"
          accept={accept}
          className={`form-control ${error ? 'is-invalid' : ''}`}
          onChange={aoSelecionar}
        />
        {error && <div className="invalid-feedback">{error}</div>}
      </div>
    </div>
  );
};
