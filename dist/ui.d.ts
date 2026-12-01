import React, { type ReactNode } from "react";
export type BolmsoAlertTone = "info" | "success" | "warning" | "error";
export interface BolmsoAlertBoxProps {
    tone?: BolmsoAlertTone;
    title?: string;
    children: ReactNode;
    action?: ReactNode;
    onDismiss?: () => void;
    className?: string;
}
export declare function BolmsoAlertBox({ tone, title, children, action, onDismiss, className, }: BolmsoAlertBoxProps): React.JSX.Element;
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
export declare function BolmsoToastProvider({ children }: {
    children: ReactNode;
}): React.JSX.Element;
export declare function useBolmsoToast(): BolmsoToastContextValue;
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
export declare function BolmsoModal({ open, onClose, title, children, footer, className, backdropClassName, closeOnBackdrop, lockScroll, showCloseButton, }: BolmsoModalProps): React.JSX.Element | null;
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
export declare function BolmsoAlertDialog({ open, tone, eyebrow, title, description, confirmLabel, cancelLabel, input, busy, onConfirm, onCancel, }: BolmsoAlertDialogProps): React.JSX.Element | null;
export declare function BolmsoConfirmDialog({ open, onClose, onConfirm, onCancel, title, message, confirmLabel, cancelLabel, tone, busy, children, }: {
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
}): React.JSX.Element;
export declare function useBolmsoAlertDialog(): {
    alert: (options: Omit<BolmsoAlertDialogOptions, "cancelLabel" | "input">) => Promise<void>;
    confirm: (options: Omit<BolmsoAlertDialogOptions, "input">) => Promise<boolean>;
    prompt: (options: BolmsoAlertDialogOptions) => Promise<string | null>;
    dialog: React.JSX.Element | null;
};
//# sourceMappingURL=ui.d.ts.map