// One component for text inputs, textareas and selects, with label + error message.
export default function FormInput({ label, name, as = 'input', error, options = [], required, className = '', ...props }) {
  const id = `field-${name}`;
  const cls = `input ${error ? 'input-error' : ''}`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      {as === 'textarea' && <textarea id={id} name={name} rows={3} className={cls} aria-invalid={!!error} {...props} />}
      {as === 'select' && (
        <select id={id} name={name} className={cls} aria-invalid={!!error} {...props}>
          {options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return <option key={opt.value} value={opt.value}>{opt.label}</option>;
          })}
        </select>
      )}
      {as === 'input' && <input id={id} name={name} className={cls} aria-invalid={!!error} {...props} />}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
