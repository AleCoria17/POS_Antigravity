import React from 'react';

const badgeVariants = {
    success: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-100 text-amber-700 border-amber-200',
    danger: 'bg-red-100 text-red-700 border-red-200',
    info: 'bg-blue-100 text-blue-700 border-blue-200',
    neutral: 'bg-surface-100 text-surface-600 border-surface-200',
};

export default function Badge({ children, variant = 'neutral', dot = false, className = '' }) {
    return (
        <span
            className={`
        inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border
        ${badgeVariants[variant]} ${className}
      `}
        >
            {dot && (
                <span
                    className={`w-1.5 h-1.5 rounded-full ${variant === 'success'
                            ? 'bg-emerald-500'
                            : variant === 'warning'
                                ? 'bg-amber-500'
                                : variant === 'danger'
                                    ? 'bg-red-500'
                                    : 'bg-surface-400'
                        }`}
                />
            )}
            {children}
        </span>
    );
}
