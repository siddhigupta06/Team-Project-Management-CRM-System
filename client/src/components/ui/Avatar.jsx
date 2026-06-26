import clsx from 'clsx';

const initials = (name = '?') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

const SIZES = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base' };

export function Avatar({ user, size = 'md', className }) {
  const color = user?.avatarColor || '#6366f1';
  return (
    <span
      title={user?.name}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        SIZES[size],
        className
      )}
      style={{ backgroundColor: color }}
    >
      {initials(user?.name)}
    </span>
  );
}

export function AvatarGroup({ users = [], max = 4, size = 'sm' }) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((u, i) => (
        <Avatar key={u?._id || i} user={u} size={size} className="ring-2 ring-white" />
      ))}
      {extra > 0 && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-medium text-slate-600 ring-2 ring-white">
          +{extra}
        </span>
      )}
    </div>
  );
}

export default Avatar;
