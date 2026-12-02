import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import '../styles/toast.css';

const ToastContext = createContext(null);

let _toastId = 0;

/**
 * @param {'success'|'error'|'warning'|'info'} type
 */
function ToastIcon({ type }) {
    if (type === 'success') {
        return (
            <svg className="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
            </svg>
        );
    }
    if (type === 'error') {
        return (
            <svg className="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <circle cx={12} cy={12} r={10} />
                <path d="M15 9l-6 6M9 9l6 6" />
            </svg>
        );
    }
    if (type === 'warning') {
        return (
            <svg className="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" />
            </svg>
        );
    }
    return (
        <svg className="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <circle cx={12} cy={12} r={10} />
            <path d="M12 16v-4M12 8h.01" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18M6 6l12 12" />
        </svg>
    );
}

/**
 * @param {{ id: number, type: string, message: string, onRemove: (id: number) => void }} props
 */
function ToastItem({ id, type, message, onRemove }) {
    const [leaving, setLeaving] = React.useState(false);

    const handleClose = () => {
        setLeaving(true);
        setTimeout(() => onRemove(id), 200);
    };

    return (
        <div className={`toast toast-${type}${leaving ? ' toast-leaving' : ''}`} role="alert">
            <ToastIcon type={type} />
            <div className="toast-body">
                <p className="toast-title">{message}</p>
            </div>
            <button className="toast-close" onClick={handleClose} aria-label="Kapat">
                <CloseIcon />
            </button>
        </div>
    );
}

/**
 * @param {{ children: React.ReactNode }} props
 */
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const timers = useRef({});

    const remove = useCallback((id) => {
        clearTimeout(timers.current[id]);
        delete timers.current[id];
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const show = useCallback((message, type = 'info', duration = 4000) => {
        const id = ++_toastId;
        setToasts((prev) => [...prev, { id, type, message }]);
        timers.current[id] = setTimeout(() => remove(id), duration);
    }, [remove]);

    return (
        <ToastContext.Provider value={show}>
            {children}
            <div className="toast-container" aria-live="polite" aria-atomic="false">
                {toasts.map((t) => (
                    <ToastItem key={t.id} {...t} onRemove={remove} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

/**
 * @returns {(message: string, type?: 'success'|'error'|'warning'|'info', duration?: number) => void}
 */
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}