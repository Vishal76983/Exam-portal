import { useCallback, useState } from 'react';

/**
 * Reusable toast notification queue shared across Admin, Teacher, and Student panels.
 */
export default function useToast(durationMs = 3600) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(
    (type, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
    },
    [durationMs]
  );

  return { toasts, showToast };
}
