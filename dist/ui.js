"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useRef, useState, } from "react";
const ALERT_TONE_STYLES = {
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
function AlertGlyph({ tone }) {
    if (tone === "error") {
        return (_jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "12", y1: "8", x2: "12", y2: "12" }), _jsx("circle", { cx: "12", cy: "16", r: "0.5", fill: "currentColor" })] }));
    }
    if (tone === "warning") {
        return (_jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "12", y1: "8", x2: "12", y2: "13" }), _jsx("circle", { cx: "12", cy: "17", r: "0.5", fill: "currentColor" })] }));
    }
    if (tone === "success") {
        return (_jsx("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("polyline", { points: "20 6 9 17 4 12" }) }));
    }
    return (_jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "12", y1: "11", x2: "12", y2: "16" }), _jsx("circle", { cx: "12", cy: "8", r: "0.5", fill: "currentColor" })] }));
}
export function BolmsoAlertBox({ tone = "info", title, children, action, onDismiss, className = "", }) {
    const s = ALERT_TONE_STYLES[tone];
    return (_jsxs("div", { role: tone === "error" || tone === "warning" ? "alert" : "status", style: {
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
        }, className: className, children: [_jsxs("div", { style: { display: "flex", minWidth: 0, alignItems: "flex-start", gap: "10px" }, children: [_jsx("span", { "aria-hidden": "true", style: {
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
                        }, children: _jsx(AlertGlyph, { tone: tone }) }), _jsxs("div", { style: { minWidth: 0, flex: 1 }, children: [title ? (_jsx("p", { style: { margin: 0, fontWeight: 600, lineHeight: 1.35 }, children: title })) : null, _jsx("div", { style: { marginTop: title ? "4px" : 0, fontSize: title ? "13px" : "14px", lineHeight: 1.45 }, children: children }), action ? _jsx("div", { style: { marginTop: "8px" }, children: action }) : null] })] }), onDismiss ? (_jsx("button", { type: "button", onClick: onDismiss, "aria-label": "Dismiss message", style: {
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    padding: "4px",
                    color: "inherit",
                    opacity: 0.7,
                }, children: _jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("line", { x1: "18", y1: "6", x2: "6", y2: "18" }), _jsx("line", { x1: "6", y1: "6", x2: "18", y2: "18" })] }) })) : null] }));
}
const BolmsoToastContext = createContext(null);
export function BolmsoToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const timers = useRef(new Map());
    const dismissToast = useCallback((id) => {
        const existing = timers.current.get(id);
        if (existing) {
            clearTimeout(existing);
            timers.current.delete(id);
        }
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);
    const showToast = useCallback((input) => {
        const id = `bolmso-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const duration = input.duration ?? 3500;
        const item = {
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
    }, [dismissToast]);
    const toast = useCallback((input) => {
        if (typeof input === "string") {
            return showToast({ message: input, tone: "info" });
        }
        return showToast(input);
    }, [showToast]);
    const updateToast = useCallback((id, updates) => {
        setToasts((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
    }, []);
    useEffect(() => {
        const activeTimers = timers.current;
        return () => {
            activeTimers.forEach((timer) => clearTimeout(timer));
            activeTimers.clear();
        };
    }, []);
    return (_jsxs(BolmsoToastContext.Provider, { value: { toast, showToast, dismissToast, updateToast }, children: [children, toasts.length > 0 ? (_jsx("div", { "aria-live": "polite", style: {
                    position: "fixed",
                    bottom: "20px",
                    right: "20px",
                    zIndex: 9999,
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    maxWidth: "min(380px, calc(100vw - 32px))",
                }, children: toasts.map((item) => (_jsx("div", { style: { boxShadow: "0 10px 25px rgba(0,0,0,0.12)", borderRadius: "12px" }, children: _jsx(BolmsoAlertBox, { tone: item.tone ?? "info", title: item.title, onDismiss: () => dismissToast(item.id), children: item.message }) }, item.id))) })) : null] }));
}
export function useBolmsoToast() {
    const ctx = useContext(BolmsoToastContext);
    if (!ctx) {
        throw new Error("useBolmsoToast must be used within BolmsoToastProvider");
    }
    return ctx;
}
export function BolmsoModal({ open, onClose, title, children, footer, className = "", backdropClassName = "", closeOnBackdrop = true, lockScroll = true, showCloseButton = true, }) {
    useEffect(() => {
        if (!open)
            return;
        const onKeyDown = (event) => {
            if (event.key === "Escape")
                onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        const prevOverflow = lockScroll ? document.body.style.overflow : "";
        if (lockScroll)
            document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            if (lockScroll)
                document.body.style.overflow = prevOverflow;
        };
    }, [open, onClose, lockScroll]);
    if (!open)
        return null;
    return (_jsx("div", { className: backdropClassName, style: backdropClassName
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
            }, onMouseDown: (event) => {
            if (closeOnBackdrop && event.target === event.currentTarget) {
                onClose();
            }
        }, children: _jsxs("div", { role: "dialog", "aria-modal": "true", className: className, style: className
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
                }, children: [title !== undefined || showCloseButton ? (_jsxs("div", { style: className
                        ? undefined
                        : {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            padding: "16px 20px",
                            borderBottom: "1px solid #e5e7eb",
                        }, children: [_jsx("div", { style: { fontWeight: 600, fontSize: "16px" }, children: title }), showCloseButton ? (_jsx("button", { type: "button", onClick: onClose, "aria-label": "Close", style: {
                                border: "none",
                                background: "transparent",
                                cursor: "pointer",
                                padding: "4px",
                                color: "inherit",
                                opacity: 0.7,
                            }, children: _jsx("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", children: _jsx("path", { d: "M18 6 6 18M6 6l12 12" }) }) })) : null] })) : null, _jsx("div", { style: className ? undefined : { overflowY: "auto", padding: "20px" }, children: children }), footer ? (_jsx("div", { style: className
                        ? undefined
                        : {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: "10px",
                            padding: "14px 20px",
                            borderTop: "1px solid #e5e7eb",
                            backgroundColor: "#f9fafb",
                        }, children: footer })) : null] }) }));
}
export function BolmsoAlertDialog({ open, tone = "default", eyebrow, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", input, busy = false, onConfirm, onCancel, }) {
    const [inputValue, setInputValue] = useState(input?.defaultValue ?? "");
    const inputRef = useRef(null);
    useEffect(() => {
        if (open) {
            setInputValue(input?.defaultValue ?? "");
        }
    }, [open, input?.defaultValue]);
    useEffect(() => {
        if (!open || !input)
            return;
        const id = window.setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
        }, 20);
        return () => window.clearTimeout(id);
    }, [open, input]);
    useEffect(() => {
        if (!open)
            return;
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !busy) {
                event.preventDefault();
                onCancel();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, busy, onCancel]);
    if (!open)
        return null;
    const headerBg = tone === "danger" ? "#fef2f2" : tone === "warning" ? "#fffbeb" : "#f9fafb";
    const headerBorder = tone === "danger" ? "#fecaca" : tone === "warning" ? "#fde68a" : "#e5e7eb";
    const eyebrowColor = tone === "danger" ? "#b91c1c" : tone === "warning" ? "#92400e" : "#047857";
    const confirmBg = tone === "danger" ? "#dc2626" : "#111827";
    const resolvedEyebrow = eyebrow ??
        (tone === "danger" ? "Confirm Action" : tone === "warning" ? "Attention" : "Notice");
    return (_jsx("div", { role: "alertdialog", "aria-modal": "true", "aria-labelledby": "bolmso-alert-dialog-title", onClick: (event) => {
            if (event.target === event.currentTarget && !busy) {
                onCancel();
            }
        }, style: {
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(3px)",
            padding: "16px",
        }, children: _jsxs("div", { style: {
                width: "100%",
                maxWidth: "440px",
                overflow: "hidden",
                borderRadius: "16px",
                border: "1px solid #e5e7eb",
                backgroundColor: "#ffffff",
                color: "#111827",
                boxShadow: "0 20px 50px rgba(0, 0, 0, 0.25)",
            }, children: [_jsxs("div", { style: {
                        borderBottom: `1px solid ${headerBorder}`,
                        backgroundColor: headerBg,
                        padding: "16px 20px",
                    }, children: [_jsx("p", { style: {
                                margin: 0,
                                fontSize: "11px",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                color: eyebrowColor,
                            }, children: resolvedEyebrow }), _jsx("h2", { id: "bolmso-alert-dialog-title", style: { margin: "4px 0 0", fontSize: "18px", fontWeight: 600 }, children: title })] }), _jsxs("form", { onSubmit: (event) => {
                        event.preventDefault();
                        onConfirm(input ? inputValue : undefined);
                    }, children: [_jsxs("div", { style: { padding: "16px 20px", fontSize: "14px", lineHeight: 1.5 }, children: [description ? (_jsx("div", { style: { color: "#4b5563" }, children: description })) : null, input ? (_jsxs("label", { style: { display: "block", marginTop: description ? "12px" : 0 }, children: [input.label ? (_jsx("span", { style: {
                                                display: "block",
                                                marginBottom: "6px",
                                                fontSize: "13px",
                                                fontWeight: 500,
                                                color: "#374151",
                                            }, children: input.label })) : null, _jsx("input", { ref: inputRef, type: input.type ?? "text", value: inputValue, placeholder: input.placeholder, onChange: (event) => setInputValue(event.target.value), style: {
                                                width: "100%",
                                                boxSizing: "border-box",
                                                borderRadius: "10px",
                                                border: "1px solid #d1d5db",
                                                padding: "9px 12px",
                                                fontSize: "14px",
                                                outline: "none",
                                            } })] })) : null] }), _jsxs("div", { style: {
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "flex-end",
                                gap: "10px",
                                borderTop: "1px solid #e5e7eb",
                                backgroundColor: "#f9fafb",
                                padding: "12px 20px",
                            }, children: [cancelLabel !== null ? (_jsx("button", { type: "button", disabled: busy, onClick: onCancel, style: {
                                        borderRadius: "8px",
                                        border: "1px solid #d1d5db",
                                        backgroundColor: "#ffffff",
                                        padding: "8px 14px",
                                        fontSize: "13px",
                                        fontWeight: 500,
                                        color: "#374151",
                                        cursor: "pointer",
                                    }, children: cancelLabel })) : null, _jsx("button", { type: "submit", disabled: busy, style: {
                                        borderRadius: "8px",
                                        border: "none",
                                        backgroundColor: confirmBg,
                                        padding: "8px 14px",
                                        fontSize: "13px",
                                        fontWeight: 500,
                                        color: "#ffffff",
                                        cursor: "pointer",
                                    }, children: confirmLabel })] })] })] }) }));
}
export function BolmsoConfirmDialog({ open, onClose, onConfirm, onCancel, title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", tone = "warning", busy = false, children, }) {
    return (_jsx(BolmsoAlertDialog, { open: open, tone: tone, title: title, description: _jsxs(_Fragment, { children: [_jsx("div", { children: message }), children ? _jsx("div", { style: { marginTop: "10px" }, children: children }) : null] }), confirmLabel: confirmLabel, cancelLabel: cancelLabel, busy: busy, onConfirm: () => {
            onConfirm();
            onClose();
        }, onCancel: () => {
            if (onCancel)
                onCancel();
            onClose();
        } }));
}
export function useBolmsoAlertDialog() {
    const [state, setState] = useState(null);
    const openDialog = useCallback((options) => new Promise((resolve) => {
        setState({ options, resolve });
    }), []);
    const alert = useCallback(async (options) => {
        await openDialog({
            ...options,
            confirmLabel: options.confirmLabel ?? "OK",
            cancelLabel: null,
        });
    }, [openDialog]);
    const confirm = useCallback(async (options) => {
        const res = await openDialog({
            tone: "warning",
            ...options,
            confirmLabel: options.confirmLabel ?? "Confirm",
            cancelLabel: options.cancelLabel ?? "Cancel",
        });
        return res === true;
    }, [openDialog]);
    const prompt = useCallback(async (options) => {
        const res = await openDialog({
            ...options,
            confirmLabel: options.confirmLabel ?? "Save",
            cancelLabel: options.cancelLabel ?? "Cancel",
        });
        return typeof res === "string" ? res : null;
    }, [openDialog]);
    const dialog = state ? (_jsx(BolmsoAlertDialog, { open: true, ...state.options, onConfirm: (val) => {
            const resolve = state.resolve;
            setState(null);
            resolve(state.options.input ? (val ?? "") : true);
        }, onCancel: () => {
            const resolve = state.resolve;
            setState(null);
            resolve(state.options.input ? null : false);
        } })) : null;
    return { alert, confirm, prompt, dialog };
}
//# sourceMappingURL=ui.js.map