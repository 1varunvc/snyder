// context/ToastContext.js
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

const ToastContext = createContext(null);

/**
 * Shows one short message at a time, with an action such as "Undo" if there is one.
 * It stays above or beside the player, since nothing may cover the video.
 */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [isHeld, setIsHeld] = useState(false); // While somebody is about to press its button

  const showToast = useCallback(
    (message, action) => setToast({ message, action }),
    []
  );

  useEffect(() => {
    if (!toast || isHeld) return undefined;
    // An action needs time to be read and reached
    const timer = setTimeout(() => setToast(null), toast.action ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, isHeld]);

  const act = () => {
    toast.action.run();
    setToast(null);
    setIsHeld(false); // The button disappears without a blur event
  };

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toastArea" role="status">
        {toast && (
          <div className="toast">
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={act}
                onFocus={() => setIsHeld(true)}
                onBlur={() => setIsHeld(false)}
                onMouseEnter={() => setIsHeld(true)}
                onMouseLeave={() => setIsHeld(false)}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
