export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-brand-600 to-brand-800 p-12 text-white lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 font-bold">T</span>
          <span className="text-xl font-semibold">TeamCRM</span>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight">Projects, tasks &amp; clients — all in one workspace.</h2>
          <p className="mt-4 max-w-md text-brand-100">
            Plan work with Kanban boards, manage your sales pipeline, and stay in sync with real-time notifications.
          </p>
        </div>
        <ul className="space-y-2 text-sm text-brand-100">
          <li>• Role-based access for Admins, Managers &amp; Developers</li>
          <li>• Task workflow: Backlog → In Progress → Completed</li>
          <li>• Live notifications powered by Socket.io</li>
        </ul>
      </div>

      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">
              T
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default AuthShell;
