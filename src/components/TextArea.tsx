interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  onChange: (valor: string) => void;
  rows?: number;
  placeholder?: string;
  error?: string;
}

export const TextArea = ({ label, name, value, onChange, rows = 3, placeholder, error }: TextAreaProps) => {
  return (
    <div className="mb-3">
      <label htmlFor={name} className="form-label">{label}</label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
};
