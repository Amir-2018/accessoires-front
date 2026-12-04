import { useCallback } from "react";
import type { ToastType } from "../components/Toast";

export function useToast() {
  const showToast = useCallback((message: string, type: ToastType = "info", duration?: number) => {
    if (typeof window !== "undefined" && (window as any).showToast) {
      (window as any).showToast(message, type, duration);
    }
  }, []);

  return { showToast };
}
