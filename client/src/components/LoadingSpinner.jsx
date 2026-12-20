export default function LoadingSpinner({ label = 'Loading…', fullScreen = false }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-slate-400 ${fullScreen ? 'min-h-screen' : 'py-16'}`} role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
