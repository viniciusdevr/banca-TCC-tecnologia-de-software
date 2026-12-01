interface CheckboxProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (marcado: boolean) => void;
}

export const Checkbox = ({ label, name, checked, onChange }: CheckboxProps) => {
  return (
    <div className="form-check mb-3">
      <input
        id={name}
        name={name}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <label htmlFor={name} className="form-check-label">{label}</label>
    </div>
  );
};
