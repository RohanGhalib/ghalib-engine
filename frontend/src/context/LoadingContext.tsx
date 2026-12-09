import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface LoadingContextType {
  startLoading: () => void;
  stopLoading: () => void;
  isLoading: boolean;
}

const LoadingContext = createContext<LoadingContextType>({
  startLoading: () => {},
  stopLoading: () => {},
  isLoading: false,
});

export const useLoading = () => useContext(LoadingContext);

export const LoadingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startLoading = useCallback(() => {
    clearTimers();
    setVisible(true);
    setProgress(28);
    timerRef.current = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + (90 - prev) * 0.18 : prev));
    }, 120);
  }, []);

  const stopLoading = useCallback(() => {
    clearTimers();
    setProgress(100);
    window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 260);
  }, []);

  useEffect(() => clearTimers, []);

  return (
    <LoadingContext.Provider value={{ startLoading, stopLoading, isLoading: visible }}>
      <div className="top-progress-track" aria-hidden="true">
        <div
          className="top-progress-bar"
          style={{
            width: `${progress}%`,
            opacity: visible ? 1 : 0,
          }}
        />
      </div>
      {children}
    </LoadingContext.Provider>
  );
};
