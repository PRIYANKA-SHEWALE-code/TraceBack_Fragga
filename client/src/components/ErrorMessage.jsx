export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200" role="alert">
      <span>{message}</span>
      {onRetry && <button onClick={onRetry} className="btn-secondary px-3 py-1">Retry</button>}
    </div>
  );
}
