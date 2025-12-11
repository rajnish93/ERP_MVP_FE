import { Toast } from "primereact/toast";
import { useRef } from "react";

let toastRef: React.RefObject<Toast | null> | null = null;

export const setToastRef = (ref: React.RefObject<Toast | null>) => {
  toastRef = ref;
};

export const showToast = {
  success: (message: string, detail?: string) => {
    toastRef?.current?.show({
      severity: "success",
      summary: message,
      detail,
      life: 3000,
    });
  },
  error: (message: string, detail?: string) => {
    toastRef?.current?.show({
      severity: "error",
      summary: message,
      detail,
      life: 5000,
    });
  },
  info: (message: string, detail?: string) => {
    toastRef?.current?.show({
      severity: "info",
      summary: message,
      detail,
      life: 3000,
    });
  },
  warn: (message: string, detail?: string) => {
    toastRef?.current?.show({
      severity: "warn",
      summary: message,
      detail,
      life: 4000,
    });
  },
};

