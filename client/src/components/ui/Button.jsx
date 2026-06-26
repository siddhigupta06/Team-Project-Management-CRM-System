import clsx from 'clsx';
import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={clsx(VARIANTS[variant] || VARIANTS.primary, className)}
      {...props}
    >
      {loading && <Spinner size={4} />}
      {children}
    </button>
  );
}

export default Button;
