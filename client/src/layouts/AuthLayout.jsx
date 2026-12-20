export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold text-white">Trace<span className="text-brand">Back</span></h1>
          <p className="mt-1 text-sm text-slate-400">Digital Investigation Platform</p>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          <p className="mb-6 mt-1 text-sm text-slate-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
