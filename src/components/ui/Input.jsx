import React from 'react';

export default function Input({
    label,
    error,
    icon: Icon,
    className = '',
    id,
    type = 'text',
    ...props
}) {
    const inputId = id || `input-${label?.toLowerCase().replace(/\s+/g, '-')}`;
    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            {label && (
                <label htmlFor={inputId} className="text-sm font-medium text-surface-700">
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400">
                        <Icon size={16} />
                    </div>
                )}
                <input
                    id={inputId}
                    type={type}
                    className={`
            w-full rounded-lg border bg-white px-3 py-2.5 text-sm
            transition-colors duration-150 ease-in-out
            placeholder:text-surface-400
            focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500
            ${Icon ? 'pl-9' : ''}
            ${error ? 'border-danger ring-1 ring-danger' : 'border-surface-300 hover:border-surface-400'}
          `}
                    {...props}
                />
            </div>
            {error && <p className="text-xs text-danger">{error}</p>}
        </div>
    );
}
