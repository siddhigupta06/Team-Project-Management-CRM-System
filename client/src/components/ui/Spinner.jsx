import clsx from 'clsx';

export function Spinner({ className, size = 5 }) {
  return (
    <svg
      className={clsx('animate-spin text-current', className)}
      style={{ width: `${size * 4}px`, height: `${size * 4}px` }}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-400">
      <Spinner size={8} />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export default Spinner;
