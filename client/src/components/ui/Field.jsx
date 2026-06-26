import clsx from 'clsx';

export function Field({ label, error, required, children, className, hint }) {
  return (
    <div className={clsx('mb-4', className)}>
      {label && (
        <label className="label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ error, className, ...props }) {
  return <input className={clsx('input', error && 'border-red-400 focus:ring-red-400', className)} {...props} />;
}

export function Textarea({ error, className, rows = 3, ...props }) {
  return (
    <textarea
      rows={rows}
      className={clsx('input resize-y', error && 'border-red-400 focus:ring-red-400', className)}
      {...props}
    />
  );
}

export function Select({ error, className, children, ...props }) {
  return (
    <select className={clsx('input', error && 'border-red-400 focus:ring-red-400', className)} {...props}>
      {children}
    </select>
  );
}

export default Field;
