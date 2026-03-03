import React, { useEffect, useState } from 'react';
import { Wallet, DoorOpen, DoorClosed, Clock, DollarSign, AlertCircle } from 'lucide-react';
import supabase from '../lib/supabaseClient';
import useAuthStore from '../stores/authStore';
import usePosStore from '../stores/posStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

export default function Caja() {
    const { profile } = useAuthStore();
    const { cashSessionId, setCashSessionId } = usePosStore();
    const toast = useToast();

    const [sessions, setSessions] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showOpen, setShowOpen] = useState(false);
    const [showClose, setShowClose] = useState(false);
    const [openingBalance, setOpeningBalance] = useState('');
    const [closingActual, setClosingActual] = useState('');
    const [sessionSalesTotal, setSessionSalesTotal] = useState(0);

    useEffect(() => {
        loadSessions();
    }, []);

    const loadSessions = async () => {
        setLoading(true);
        const { data } = await supabase
            .from('cash_sessions')
            .select('*, profiles(full_name)')
            .order('opened_at', { ascending: false });
        setSessions(data || []);

        const openSession = (data || []).find((s) => s.status === 'open');
        if (openSession) {
            setActiveSession(openSession);
            setCashSessionId(openSession.id);
        } else {
            setActiveSession(null);
            setCashSessionId(null);
        }

        setLoading(false);
    };

    const handleOpenCash = async () => {
        if (!openingBalance || Number(openingBalance) < 0) {
            toast('Ingresa un monto válido', 'error');
            return;
        }

        const { data, error } = await supabase
            .from('cash_sessions')
            .insert({
                tenant_id: profile.tenant_id,
                user_id: profile.id,
                opening_balance: Number(openingBalance),
                status: 'open',
            })
            .select()
            .single();

        if (error) {
            toast(error.message, 'error');
            return;
        }
        setCashSessionId(data.id);
        setActiveSession(data);
        toast('Caja abierta exitosamente', 'success');
        setShowOpen(false);
        setOpeningBalance('');
        loadSessions();
    };

    const handlePrepareClose = async () => {
        // Calculate total sales in this session
        const { data: sales } = await supabase
            .from('sales')
            .select('total_amount')
            .eq('cash_session_id', activeSession.id);
        const total = (sales || []).reduce((sum, s) => sum + Number(s.total_amount), 0);
        setSessionSalesTotal(total);
        setShowClose(true);
    };

    const handleCloseCash = async () => {
        const expected = Number(activeSession.opening_balance) + sessionSalesTotal;

        const { error } = await supabase
            .from('cash_sessions')
            .update({
                closed_at: new Date().toISOString(),
                closing_expected: expected,
                closing_actual: Number(closingActual),
                status: 'closed',
            })
            .eq('id', activeSession.id);

        if (error) {
            toast(error.message, 'error');
            return;
        }
        setCashSessionId(null);
        setActiveSession(null);
        toast('Caja cerrada', 'success');
        setShowClose(false);
        setClosingActual('');
        loadSessions();
    };

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    const formatDate = (dateStr) =>
        new Date(dateStr).toLocaleString('es-AR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-surface-900">Caja Registradora</h1>
                    <p className="text-surface-500 text-sm mt-1">Gestiona la apertura y cierre de caja</p>
                </div>
                {!activeSession ? (
                    <Button icon={DoorOpen} onClick={() => setShowOpen(true)}>Abrir Caja</Button>
                ) : (
                    <Button variant="danger" icon={DoorClosed} onClick={handlePrepareClose}>Cerrar Caja</Button>
                )}
            </div>

            {/* Active Session Banner */}
            {activeSession && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 mb-8 animate-slide-up">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                            <Wallet size={20} className="text-white" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-emerald-900">Caja Abierta</h3>
                            <p className="text-sm text-emerald-600">
                                Abierta {formatDate(activeSession.opened_at)}
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="bg-white/60 rounded-lg p-3">
                            <p className="text-xs text-emerald-600">Fondo de caja</p>
                            <p className="text-lg font-bold text-emerald-900">{formatCurrency(activeSession.opening_balance)}</p>
                        </div>
                        <div className="bg-white/60 rounded-lg p-3">
                            <p className="text-xs text-emerald-600">Sesión ID</p>
                            <p className="text-sm font-mono text-emerald-700 truncate">{activeSession.id.slice(0, 8)}...</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Sessions History */}
            <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-surface-200">
                    <h3 className="font-semibold text-surface-900">Historial de Sesiones</h3>
                </div>
                {sessions.length === 0 ? (
                    <div className="flex flex-col items-center py-12 text-surface-400">
                        <Clock size={40} strokeWidth={1} className="mb-3" />
                        <p>No hay sesiones registradas</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50">
                                <tr>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">Cajero</th>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">Apertura</th>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">Cierre</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Fondo</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Esperado</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Declarado</th>
                                    <th className="text-center py-3 px-4 font-semibold text-surface-600">Estado</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {sessions.map((session) => {
                                    const diff = Number(session.closing_actual) - Number(session.closing_expected);
                                    return (
                                        <tr key={session.id} className="hover:bg-surface-50 transition-colors">
                                            <td className="py-3 px-4 font-medium">{session.profiles?.full_name || '—'}</td>
                                            <td className="py-3 px-4 text-surface-600">{formatDate(session.opened_at)}</td>
                                            <td className="py-3 px-4 text-surface-600">{session.closed_at ? formatDate(session.closed_at) : '—'}</td>
                                            <td className="py-3 px-4 text-right">{formatCurrency(session.opening_balance)}</td>
                                            <td className="py-3 px-4 text-right">{session.status === 'closed' ? formatCurrency(session.closing_expected) : '—'}</td>
                                            <td className="py-3 px-4 text-right">
                                                {session.status === 'closed' ? (
                                                    <span className={diff < 0 ? 'text-red-600 font-semibold' : diff > 0 ? 'text-emerald-600 font-semibold' : ''}>
                                                        {formatCurrency(session.closing_actual)}
                                                    </span>
                                                ) : '—'}
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <Badge variant={session.status === 'open' ? 'success' : 'neutral'} dot>
                                                    {session.status === 'open' ? 'Abierta' : 'Cerrada'}
                                                </Badge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Open Cash Modal */}
            <Modal isOpen={showOpen} onClose={() => setShowOpen(false)} title="Abrir Caja">
                <div className="space-y-4">
                    <Input
                        label="Fondo de caja inicial"
                        type="number"
                        step="0.01"
                        icon={DollarSign}
                        placeholder="0.00"
                        value={openingBalance}
                        onChange={(e) => setOpeningBalance(e.target.value)}
                    />
                    <Button onClick={handleOpenCash} className="w-full" size="lg">
                        Abrir Caja
                    </Button>
                </div>
            </Modal>

            {/* Close Cash Modal */}
            <Modal isOpen={showClose} onClose={() => setShowClose(false)} title="Cerrar Caja">
                <div className="space-y-4">
                    <div className="bg-surface-50 rounded-xl p-4 space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-surface-500">Fondo inicial</span>
                            <span className="font-semibold">{formatCurrency(activeSession?.opening_balance || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-surface-500">Ventas del turno</span>
                            <span className="font-semibold text-emerald-600">{formatCurrency(sessionSalesTotal)}</span>
                        </div>
                        <div className="flex justify-between text-base font-bold pt-2 border-t border-surface-200">
                            <span>Total esperado</span>
                            <span>{formatCurrency((activeSession?.opening_balance || 0) + sessionSalesTotal)}</span>
                        </div>
                    </div>
                    <Input
                        label="Monto declarado en caja"
                        type="number"
                        step="0.01"
                        icon={DollarSign}
                        placeholder="0.00"
                        value={closingActual}
                        onChange={(e) => setClosingActual(e.target.value)}
                    />
                    {closingActual && (
                        <div className={`rounded-xl p-3 text-sm ${Number(closingActual) - ((activeSession?.opening_balance || 0) + sessionSalesTotal) < 0
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                            <span className="flex items-center gap-2">
                                <AlertCircle size={14} />
                                Diferencia: {formatCurrency(Number(closingActual) - ((activeSession?.opening_balance || 0) + sessionSalesTotal))}
                            </span>
                        </div>
                    )}
                    <Button variant="danger" onClick={handleCloseCash} className="w-full" size="lg">
                        Confirmar Cierre
                    </Button>
                </div>
            </Modal>
        </div>
    );
}
