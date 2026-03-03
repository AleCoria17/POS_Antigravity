import React, { useState } from 'react';
import { Settings, CreditCard, Percent, Save } from 'lucide-react';
import usePosStore from '../stores/posStore';
import useAuthStore from '../stores/authStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';

export default function Configuracion() {
    const { paymentMultipliers, setPaymentMultiplier } = usePosStore();
    const { profile } = useAuthStore();
    const toast = useToast();

    const [cardMultiplier, setCardMultiplier] = useState(
        ((paymentMultipliers.card - 1) * 100).toFixed(1)
    );
    const [transferMultiplier, setTransferMultiplier] = useState(
        ((paymentMultipliers.transfer - 1) * 100).toFixed(1)
    );

    const handleSave = () => {
        setPaymentMultiplier('card', 1 + Number(cardMultiplier) / 100);
        setPaymentMultiplier('transfer', 1 + Number(transferMultiplier) / 100);
        toast('Configuración guardada', 'success');
    };

    return (
        <div className="p-6 lg:p-8 animate-fade-in">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-surface-900">Configuración</h1>
                <p className="text-surface-500 text-sm mt-1">Ajustes del sistema de punto de venta</p>
            </div>

            <div className="max-w-2xl space-y-6">
                {/* Negocio Info */}
                <div className="bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-4 flex items-center gap-2">
                        <Settings size={18} className="text-brand-500" />
                        Información del Negocio
                    </h3>
                    <div className="space-y-3">
                        <div className="flex justify-between py-2 border-b border-surface-100">
                            <span className="text-sm text-surface-500">Negocio</span>
                            <span className="text-sm font-medium">{profile?.tenants?.name || '—'}</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-surface-100">
                            <span className="text-sm text-surface-500">Usuario</span>
                            <span className="text-sm font-medium">{profile?.full_name || '—'}</span>
                        </div>
                        <div className="flex justify-between py-2">
                            <span className="text-sm text-surface-500">Rol</span>
                            <span className="text-sm font-medium capitalize">{profile?.role || '—'}</span>
                        </div>
                    </div>
                </div>

                {/* Payment Multipliers */}
                <div className="bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-2 flex items-center gap-2">
                        <Percent size={18} className="text-brand-500" />
                        Recargos por Método de Pago
                    </h3>
                    <p className="text-sm text-surface-500 mb-4">
                        Configura el porcentaje de recargo o descuento aplicado automáticamente. Usa valores negativos para descuentos.
                    </p>
                    <div className="space-y-4">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center flex-shrink-0">
                                <CreditCard size={18} className="text-brand-600" />
                            </div>
                            <div className="flex-1">
                                <label className="text-sm font-medium text-surface-700">Recargo Tarjeta (%)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={cardMultiplier}
                                    onChange={(e) => setCardMultiplier(e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-surface-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                                <CreditCard size={18} className="text-amber-600" />
                            </div>
                            <div className="flex-1">
                                <label className="text-sm font-medium text-surface-700">Ajuste Transferencia (%)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={transferMultiplier}
                                    onChange={(e) => setTransferMultiplier(e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-surface-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="mt-6">
                        <Button icon={Save} onClick={handleSave}>Guardar Cambios</Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
