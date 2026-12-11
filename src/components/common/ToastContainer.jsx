export default function ToastContainer({ toasts }) {
  if (!toasts?.length) return null;

  return (
    <div id="toast-container" className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast is-${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
