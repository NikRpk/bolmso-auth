"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type BolmsoAlertTone = "info" | "success" | "warning" | "error";

export interface BolmsoAlertBoxProps {
  tone?: BolmsoAlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_TONE_STYLES: Record<
  BolmsoAlertTone,
  { border: string; bg: string; text: string; badgeBg: string; badgeText: string }
> = {
  error: {
    border: "#fecaca",
    bg: "#fef2f2",
    text: "#7f1d1d",
    badgeBg: "#dc2626",
    badgeText: "#ffffff",
  },
  warning: {
    border: "#fde68a",
    bg: "#fffbeb",
    text: "#78350f",
    badgeBg: "#d97706",
    badgeText: "#ffffff",
  },
  success: {
    border: "#bbf7d0",
    bg: "#f0fdf4",
    text: "#14532d",
    badgeBg: "#15803d",
    badgeText: "#ffffff",
  },
  info: {
    border: "#d1d5db",
    bg: "#f9fafb",
    text: "#111827",
    badgeBg: "#2563eb",
    badgeText: "#ffffff",
  },
};

function AlertGlyph({ tone }: { tone: BolmsoAlertTone }) {
  if (tone === "error") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="8" x2="12" y2="12" />
        <circle cx="12" cy="16" r="0.5" fill="currentColor" />
      </svg>
    );
  }
  if (tone === "warning") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="8" x2="12" y2="13" />
        <circle cx="12" cy="17" r="0.5" fill="currentColor" />
      </svg>
    );
  }
  if (tone === "success") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="8" r="0.5" fill="currentColor" />
    </svg>
  );
}

export function BolmsoAlertBox({
  tone = "info",
  title,
  children,
  action,
  onDismiss,
  className = "",
}: BolmsoAlertBoxProps) {
  const s = ALERT_TONE_STYLES[tone];

  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "12px",
        borderRadius: "12px",
        border: `1px solid ${s.border}`,
        backgroundColor: s.bg,
        color: s.text,
        padding: "12px 14px",
        fontSize: "14px",
      }}
      className={className}
    >
      <div style={{ display: "flex", minWidth: 0, alignItems: "flex-start", gap: "10px" }}>
        <span
          aria-hidden="true"
          style={{
            marginTop: "2px",
            display: "inline-flex",
            width: "20px",
            height: "20px",
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "6px",
            backgroundColor: s.badgeBg,
            color: s.badgeText,
          }}
        >
          <AlertGlyph tone={tone} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          {title ? (
            <p style={{ margin: 0, fontWeight: 600, lineHeight: 1.35 }}>{title}</p>
          ) : null}
          <div style={{ marginTop: title ? "4px" : 0, fontSize: title ? "13px" : "14px", lineHeight: 1.45 }}>
            {children}
          </div>
          {action ? <div style={{ marginTop: "8px" }}>{action}</div> : null}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            padding: "4px",
            color: "inherit",
            opacity: 0.7,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

export interface BolmsoToastItem {
  id: string;
  message: string;
  title?: string;
  tone?: BolmsoAlertTone;
  duration?: number;
}

export interface BolmsoToastInput {
  message: string;
  title?: string;
  tone?: BolmsoAlertTone;
  duration?: number;
}

export interface BolmsoToastContextValue {
  toast: (input: string | BolmsoToastInput) => string;
  showToast: (input: Omit<BolmsoToastItem, "id">) => string;
  dismissToast: (id: string) => void;
  updateToast: (id: string, updates: Partial<BolmsoToastItem>) => void;
}

const BolmsoToastContext = createContext<BolmsoToastContextValue | null>(null);

export function BolmsoToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<BolmsoToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existing = timers.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (input: Omit<BolmsoToastItem, "id">) => {
      const id = `bolmso-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = input.duration ?? 3500;
      const item: BolmsoToastItem = {
        tone: "info",
        ...input,
        id,
        duration,
      };
      setToasts((prev) => [...prev, item]);
      if (duration > 0 && typeof window !== "undefined") {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismissToast],
  );

  const toast = useCallback(
    (input: string | BolmsoToastInput) => {
      if (typeof input === "string") {
        return showToast({ message: input, tone: "info" });
      }
      return showToast(input);
    },
    [showToast],
  );

  const updateToast = useCallback(
    (id: string, updates: Partial<BolmsoToastItem>) => {
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
      );
    },
    [],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  return (
    <BolmsoToastContext.Provider
      value={{ toast, showToast, dismissToast, updateToast }}
    >
      {children}
      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            maxWidth: "min(380px, calc(100vw - 32px))",
          }}
        >
          {toasts.map((item) => (
            <div key={item.id} style={{ boxShadow: "0 10px 25px rgba(0,0,0,0.12)", borderRadius: "12px" }}>
              <BolmsoAlertBox
                tone={item.tone ?? "info"}
                title={item.title}
                onDismiss={() => dismissToast(item.id)}
              >
                {item.message}
              </BolmsoAlertBox>
            </div>
          ))}
        </div>
      ) : null}
    </BolmsoToastContext.Provider>
  );
}

export function useBolmsoToast() {
  const ctx = useContext(BolmsoToastContext);
  if (!ctx) {
    throw new Error("useBolmsoToast must be used within BolmsoToastProvider");
  }
  return ctx;
}

export interface BolmsoModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  backdropClassName?: string;
  closeOnBackdrop?: boolean;
  lockScroll?: boolean;
  showCloseButton?: boolean;
}

export function BolmsoModal({
  open,
  onClose,
  title,
  children,
  footer,
  className = "",
  backdropClassName = "",
  closeOnBackdrop = true,
  lockScroll = true,
  showCloseButton = true,
}: BolmsoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = lockScroll ? document.body.style.overflow : "";
    if (lockScroll) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (lockScroll) document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, lockScroll]);

  if (!open) return null;

  return (
    <div
      className={backdropClassName}
      style={
        backdropClassName
          ? undefined
          : {
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(0, 0, 0, 0.45)",
              backdropFilter: "blur(3px)",
              padding: "16px",
            }
      }
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={className}
        style={
          className
            ? undefined
            : {
                position: "relative",
                display: "flex",
                flexDirection: "column",
                width: "100%",
                maxWidth: "560px",
                maxHeight: "88vh",
                borderRadius: "16px",
                backgroundColor: "#ffffff",
                color: "#111827",
                boxShadow: "0 20px 50px rgba(0, 0, 0, 0.2)",
                overflow: "hidden",
              }
        }
      >
        {title !== undefined || showCloseButton ? (
          <div
            style={
              className
                ? undefined
                : {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "16px 20px",
                    borderBottom: "1px solid #e5e7eb",
                  }
            }
          >
            <div style={{ fontWeight: 600, fontSize: "16px" }}>{title}</div>
            {showCloseButton ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "4px",
                  color: "inherit",
                  opacity: 0.7,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            ) : null}
          </div>
        ) : null}
        <div style={className ? undefined : { overflowY: "auto", padding: "20px" }}>
          {children}
        </div>
        {footer ? (
          <div
            style={
              className
                ? undefined
                : {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: "10px",
                    padding: "14px 20px",
                    borderTop: "1px solid #e5e7eb",
                    backgroundColor: "#f9fafb",
                  }
            }
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type BolmsoDialogTone = "default" | "warning" | "danger";

export interface BolmsoAlertDialogOptions {
  tone?: BolmsoDialogTone;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string | null;
  input?: {
    label?: string;
    defaultValue?: string;
    placeholder?: string;
    type?: string;
  };
}

export interface BolmsoAlertDialogProps extends BolmsoAlertDialogOptions {
  open: boolean;
  busy?: boolean;
  onConfirm: (inputValue?: string) => void;
  onCancel: () => void;
}

export function BolmsoAlertDialog({
  open,
  tone = "default",
  eyebrow,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  input,
  busy = false,
  onConfirm,
  onCancel,
}: BolmsoAlertDialogProps) {
  const [inputValue, setInputValue] = useState(input?.defaultValue ?? "");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setInputValue(input?.defaultValue ?? "");
    }
  }, [open, input?.defaultValue]);

  useEffect(() => {
    if (!open || !input) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    return () => window.clearTimeout(id);
  }, [open, input]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const headerBg =
    tone === "danger" ? "#fef2f2" : tone === "warning" ? "#fffbeb" : "#f9fafb";
  const headerBorder =
    tone === "danger" ? "#fecaca" : tone === "warning" ? "#fde68a" : "#e5e7eb";
  const eyebrowColor =
    tone === "danger" ? "#b91c1c" : tone === "warning" ? "#92400e" : "#047857";
  const confirmBg = tone === "danger" ? "#dc2626" : "#111827";
  const resolvedEyebrow =
    eyebrow ??
    (tone === "danger" ? "Confirm Action" : tone === "warning" ? "Attention" : "Notice");

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="bolmso-alert-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0, 0, 0, 0.45)",
        backdropFilter: "blur(3px)",
        padding: "16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "440px",
          overflow: "hidden",
          borderRadius: "16px",
          border: "1px solid #e5e7eb",
          backgroundColor: "#ffffff",
          color: "#111827",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            borderBottom: `1px solid ${headerBorder}`,
            backgroundColor: headerBg,
            padding: "16px 20px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: eyebrowColor,
            }}
          >
            {resolvedEyebrow}
          </p>
          <h2
            id="bolmso-alert-dialog-title"
            style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: 600 }}
          >
            {title}
          </h2>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm(input ? inputValue : undefined);
          }}
        >
          <div style={{ padding: "16px 20px", fontSize: "14px", lineHeight: 1.5 }}>
            {description ? (
              <div style={{ color: "#4b5563" }}>{description}</div>
            ) : null}
            {input ? (
              <label style={{ display: "block", marginTop: description ? "12px" : 0 }}>
                {input.label ? (
                  <span
                    style={{
                      display: "block",
                      marginBottom: "6px",
                      fontSize: "13px",
                      fontWeight: 500,
                      color: "#374151",
                    }}
                  >
                    {input.label}
                  </span>
                ) : null}
                <input
                  ref={inputRef}
                  type={input.type ?? "text"}
                  value={inputValue}
                  placeholder={input.placeholder}
                  onChange={(event) => setInputValue(event.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    padding: "9px 12px",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </label>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
              borderTop: "1px solid #e5e7eb",
              backgroundColor: "#f9fafb",
              padding: "12px 20px",
            }}
          >
            {cancelLabel !== null ? (
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                style={{
                  borderRadius: "8px",
                  border: "1px solid #d1d5db",
                  backgroundColor: "#ffffff",
                  padding: "8px 14px",
                  fontSize: "13px",
                  fontWeight: 500,
                  color: "#374151",
                  cursor: "pointer",
                }}
              >
                {cancelLabel}
              </button>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              style={{
                borderRadius: "8px",
                border: "none",
                backgroundColor: confirmBg,
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 500,
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BolmsoConfirmDialog({
  open,
  onClose,
  onConfirm,
  onCancel,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "warning",
  busy = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onCancel?: () => void;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: BolmsoDialogTone;
  busy?: boolean;
  children?: ReactNode;
}) {
  return (
    <BolmsoAlertDialog
      open={open}
      tone={tone}
      title={title}
      description={
        <>
          <div>{message}</div>
          {children ? <div style={{ marginTop: "10px" }}>{children}</div> : null}
        </>
      }
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      busy={busy}
      onConfirm={() => {
        onConfirm();
        onClose();
      }}
      onCancel={() => {
        if (onCancel) onCancel();
        onClose();
      }}
    />
  );
}

export function useBolmsoAlertDialog() {
  const [state, setState] = useState<{
    options: BolmsoAlertDialogOptions;
    resolve: (value: string | boolean | null) => void;
  } | null>(null);

  const openDialog = useCallback(
    (options: BolmsoAlertDialogOptions) =>
      new Promise<string | boolean | null>((resolve) => {
        setState({ options, resolve });
      }),
    [],
  );

  const alert = useCallback(
    async (options: Omit<BolmsoAlertDialogOptions, "cancelLabel" | "input">) => {
      await openDialog({
        ...options,
        confirmLabel: options.confirmLabel ?? "OK",
        cancelLabel: null,
      });
    },
    [openDialog],
  );

  const confirm = useCallback(
    async (options: Omit<BolmsoAlertDialogOptions, "input">) => {
      const res = await openDialog({
        tone: "warning",
        ...options,
        confirmLabel: options.confirmLabel ?? "Confirm",
        cancelLabel: options.cancelLabel ?? "Cancel",
      });
      return res === true;
    },
    [openDialog],
  );

  const prompt = useCallback(
    async (options: BolmsoAlertDialogOptions) => {
      const res = await openDialog({
        ...options,
        confirmLabel: options.confirmLabel ?? "Save",
        cancelLabel: options.cancelLabel ?? "Cancel",
      });
      return typeof res === "string" ? res : null;
    },
    [openDialog],
  );

  const dialog = state ? (
    <BolmsoAlertDialog
      open
      {...state.options}
      onConfirm={(val) => {
        const resolve = state.resolve;
        setState(null);
        resolve(state.options.input ? (val ?? "") : true);
      }}
      onCancel={() => {
        const resolve = state.resolve;
        setState(null);
        resolve(state.options.input ? null : false);
      }}
    />
  ) : null;

  return { alert, confirm, prompt, dialog };
}
