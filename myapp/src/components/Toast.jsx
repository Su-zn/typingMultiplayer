import React from 'react';
import { createPortal } from 'react-dom';

function Toast({ message, onClose, type = 'info' }) {
    // ... logic remains same ...
    const bgColor = type === 'success' ? 'bg-green-600' :
        type === 'error' ? 'bg-red-600' :
            type === 'warning' ? 'bg-yellow-600' :
                'bg-blue-600';

    const getBgColor = () => {
        switch (type) {
            case 'success': return '#16a34a'; // green-600
            case 'error': return '#dc2626';   // red-600
            case 'warning': return '#ca8a04'; // yellow-600
            default: return '#2563eb';        // blue-600
        }
    };

    const getIcon = () => {
        switch (type) {
            case 'success':
                return (
                    <svg className="w-5 h-5 flex-shrink-0 opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                );
            case 'error':
                return (
                    <svg className="w-5 h-5 flex-shrink-0 opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                );
            case 'warning':
                return (
                    <svg className="w-5 h-5 flex-shrink-0 opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                );
            default:
                return (
                    <svg className="w-5 h-5 flex-shrink-0 opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
        }
    };

    return (
        <div
            className={`${bgColor} text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 min-w-[320px] max-w-[450px] animate-slide-in`}
            style={{
                animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                backgroundColor: getBgColor(),
                marginBottom: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(8px)'
            }}
        >
            {getIcon()}
            <div className="flex-1 text-[15px] font-semibold tracking-wide leading-relaxed pl-1" style={{ paddingRight: '8px' }}>
                {message}
            </div>
            <button
                onClick={onClose}
                className="text-white/80 hover:text-white transition-opacity font-medium text-2xl flex items-center justify-center w-8 h-8 rounded-full hover:bg-white/10"
                aria-label="Close"
            >
                ×
            </button>
        </div>
    );
}

function ToastContainer({ toasts, onRemove }) {
    return createPortal(
        <div
            className="fixed top-20 md:top-24 right-4 md:right-6 z-[10000] flex flex-col items-end pointer-events-none"
        >
            {toasts.map((toast) => (
                <div key={toast.id} style={{ pointerEvents: 'auto' }}>
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => onRemove(toast.id)}
                    />
                </div>
            ))}
        </div>,
        document.body
    );
}

export { Toast, ToastContainer };
