import React, { useEffect, useState } from 'react';
import {
    Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Banknote, ArrowRightLeft,
    PauseCircle, PlayCircle, Receipt, X, Calculator, User,
} from 'lucide-react';
import useInventoryStore from '../stores/inventoryStore';
import usePosStore from '../stores/posStore';
import useAuthStore from '../stores/authStore';
import supabase from '../lib/supabaseClient';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

/* ─── Payment Modal Component ─── */
function PaymentModal({ isOpen, onClose, onConfirm, total, posStore }) {
    const [cashReceived, setCashReceived] = useState('');

    const ticket = posStore.getActiveTicket();
    const paymentMethod = ticket?.paymentMethod || 'cash';
    const multiplier = posStore.paymentMultipliers[paymentMethod] || 1;
    const adjustedTotal = total * multiplier;
    const change = paymentMethod === 'cash' ? Math.max(0, Number(cashReceived) - adjustedTotal) : 0;

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    const paymentMethods = [
        { key: 'cash', label: 'Efectivo', icon: Banknote, color: 'bg-emerald-500' },
        { key: 'card', label: 'Tarjeta', icon: CreditCard, color: 'bg-brand-600' },
        { key: 'transfer', label: 'Transferencia', icon: ArrowRightLeft, color: 'bg-amber-500' },
    ];

    const quickAmounts = [100, 200, 500, 1000, 2000, 5000];

    const handleConfirm = () => {
        if (paymentMethod === 'cash' && Number(cashReceived) < adjustedTotal) return;
        onConfirm(paymentMethod, adjustedTotal);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Cobrar Venta" size="lg">
            <div className="space-y-6">
                {/* Payment Method Selector */}
                <div>
                    <p className="text-sm font-medium text-surface-600 mb-3">Método de pago</p>
                    <div className="grid grid-cols-3 gap-3">
                        {paymentMethods.map((method) => (
                            <button
                                key={method.key}
                                onClick={() => posStore.setPaymentMethod(method.key)}
                                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all
                  ${paymentMethod === method.key
                                        ? 'border-brand-500 bg-brand-50 shadow-glow'
                                        : 'border-surface-200 hover:border-surface-300'
                                    }`}
                            >
                                <div className={`w-10 h-10 rounded-xl ${method.color} flex items-center justify-center`}>
                                    <method.icon size={20} className="text-white" />
                                </div>
                                <span className="text-sm font-medium">{method.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Surcharge for card */}
                {paymentMethod === 'card' && multiplier !== 1 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">
                        Recargo por tarjeta: {((multiplier - 1) * 100).toFixed(1)}%
                    </div>
                )}

                {/* Total Display */}
                <div className="bg-surface-50 rounded-xl p-6 text-center">
                    <p className="text-sm text-surface-500 mb-1">Total a cobrar</p>
                    <p className="text-4xl font-extrabold text-surface-900">{formatCurrency(adjustedTotal)}</p>
                </div>

                {/* Cash Calculator */}
                {paymentMethod === 'cash' && (
                    <div className="space-y-3">
                        <Input
                            label="Efectivo recibido"
                            type="number"
                            step="0.01"
                            icon={Calculator}
                            value={cashReceived}
                            onChange={(e) => setCashReceived(e.target.value)}
                            placeholder="0.00"
                        />
                        <div className="flex flex-wrap gap-2">
                            {quickAmounts.map((amount) => (
                                <button
                                    key={amount}
                                    onClick={() => setCashReceived(String(amount))}
                                    className="px-3 py-1.5 rounded-lg bg-surface-100 text-surface-700 text-sm font-medium hover:bg-surface-200 transition-colors"
                                >
                                    ${amount.toLocaleString()}
                                </button>
                            ))}
                        </div>
                        {Number(cashReceived) > 0 && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center animate-fade-in">
                                <p className="text-sm text-emerald-600 mb-1">Vuelto</p>
                                <p className="text-2xl font-bold text-emerald-700">{formatCurrency(change)}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Confirm Button */}
                <Button
                    onClick={handleConfirm}
                    className="w-full"
                    size="xl"
                    disabled={paymentMethod === 'cash' && Number(cashReceived) < adjustedTotal}
                >
                    <Receipt size={20} />
                    Confirmar Pago
                </Button>
            </div>
        </Modal>
    );
}

/* ─── POS Page ─── */
export default function POS() {
    const { products, fetchProducts, fetchCategories, categories } = useInventoryStore();
    const posStore = usePosStore();
    const { profile } = useAuthStore();
    const toast = useToast();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [showPayment, setShowPayment] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const ticket = posStore.getActiveTicket();
    const subtotal = posStore.getSubtotal();
    const total = posStore.getTotal();

    const filteredProducts = products.filter((p) => {
        const matchesSearch =
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.barcode && p.barcode.includes(searchQuery));
        const matchesCat = !selectedCategory || p.category_id === selectedCategory;
        return matchesSearch && matchesCat && Number(p.current_stock) > 0;
    });

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    const handleAddToTicket = (product) => {
        if (!ticket || ticket.status !== 'open') {
            toast('El ticket actual no está abierto', 'error');
            return;
        }
        posStore.addItem(product, product.is_fractional ? 0.5 : 1);
        toast(`${product.name} agregado`, 'success');
    };

    const handlePayment = async (paymentMethod, finalTotal) => {
        if (!posStore.cashSessionId) {
            toast('Debes abrir la caja primero', 'error');
            return;
        }
        if (!ticket || ticket.items.length === 0) return;

        setProcessing(true);
        try {
            // Create sale
            const { data: sale, error: saleError } = await supabase
                .from('sales')
                .insert({
                    tenant_id: profile.tenant_id,
                    cash_session_id: posStore.cashSessionId,
                    total_amount: finalTotal,
                    payment_method: paymentMethod,
                })
                .select()
                .single();
            if (saleError) throw saleError;

            // Create sale items
            const saleItems = ticket.items.map((item) => ({
                sale_id: sale.id,
                product_id: item.productId,
                quantity: item.quantity,
                unit_price: item.unitPrice,
                subtotal: item.subtotal,
            }));
            const { error: itemsError } = await supabase.from('sale_items').insert(saleItems);
            if (itemsError) throw itemsError;

            posStore.markTicketPaid();
            posStore.removeTicket(posStore.activeTicketIndex);
            await fetchProducts(); // Refresh stock

            toast('¡Venta completada exitosamente!', 'success');
            setShowPayment(false);
        } catch (error) {
            toast(`Error al procesar venta: ${error.message}`, 'error');
        } finally {
            setProcessing(false);
        }
    };

    // Render ticket status color
    const ticketStatusColor = (status) => {
        if (status === 'open') return 'bg-emerald-500';
        if (status === 'suspended') return 'bg-amber-500';
        return 'bg-surface-400';
    };

    return (
        <div className="flex h-[calc(100vh-56px)] lg:h-screen overflow-hidden">
            {/* ─── Left Column: Products (65%) ─── */}
            <div className="flex-1 lg:w-[65%] flex flex-col bg-surface-50 border-r border-surface-200 min-w-0">
                {/* Search + Category Bar */}
                <div className="p-4 bg-white border-b border-surface-200 space-y-3">
                    <Input
                        icon={Search}
                        placeholder="Buscar producto o escanear código..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full"
                    />
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        <button
                            onClick={() => setSelectedCategory('')}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors
                ${!selectedCategory ? 'bg-brand-600 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'}`}
                        >
                            Todos
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setSelectedCategory(cat.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors
                  ${selectedCategory === cat.id ? 'bg-brand-600 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'}`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-4">
                    {filteredProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-surface-400">
                            <ShoppingCart size={48} strokeWidth={1} className="mb-3" />
                            <p className="text-lg font-medium">No se encontraron productos</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                            {filteredProducts.map((product) => (
                                <button
                                    key={product.id}
                                    onClick={() => handleAddToTicket(product)}
                                    className="bg-white rounded-xl border border-surface-200 p-4 text-left card-hover group"
                                >
                                    <div className="w-full aspect-square bg-gradient-to-br from-brand-50 to-brand-100 rounded-lg mb-3 flex items-center justify-center">
                                        <ShoppingCart size={24} className="text-brand-400 group-hover:scale-110 transition-transform" />
                                    </div>
                                    <p className="text-sm font-semibold text-surface-900 truncate">{product.name}</p>
                                    <p className="text-xs text-surface-400 mt-0.5">
                                        Stock: {Number(product.current_stock)}{product.is_fractional ? ' kg' : ''}
                                    </p>
                                    <p className="text-base font-bold text-brand-600 mt-1">{formatCurrency(product.price)}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* ─── Right Column: Ticket (35%) ─── */}
            <div className="w-[350px] lg:w-[35%] flex flex-col bg-white max-w-md">
                {/* Ticket Tabs */}
                <div className="flex items-center gap-1 px-3 pt-3 overflow-x-auto">
                    {posStore.tickets.map((tk, index) => (
                        <button
                            key={tk.id}
                            onClick={() => posStore.switchTicket(index)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap transition-colors
                ${index === posStore.activeTicketIndex
                                    ? 'bg-surface-50 text-surface-900 border border-b-0 border-surface-200'
                                    : 'text-surface-500 hover:text-surface-700 hover:bg-surface-50'
                                }`}
                        >
                            <span className={`w-2 h-2 rounded-full ${ticketStatusColor(tk.status)}`} />
                            Ticket #{tk.ticketNumber}
                        </button>
                    ))}
                    <button
                        onClick={() => posStore.newTicket()}
                        className="p-2 rounded-lg text-surface-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                        <Plus size={16} />
                    </button>
                </div>

                {/* Ticket Content */}
                <div className="flex-1 flex flex-col border-t border-surface-200 overflow-hidden">
                    {/* Client */}
                    <div className="px-4 py-3 border-b border-surface-100">
                        <div className="flex items-center gap-2">
                            <User size={14} className="text-surface-400" />
                            <input
                                type="text"
                                placeholder="Cliente (opcional)"
                                value={ticket?.clientName || ''}
                                onChange={(e) => posStore.setClientName(e.target.value)}
                                className="flex-1 text-sm bg-transparent border-none outline-none placeholder:text-surface-400"
                            />
                        </div>
                    </div>

                    {/* Items List */}
                    <div className="flex-1 overflow-y-auto px-4 py-2">
                        {!ticket || ticket.items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-surface-300">
                                <Receipt size={40} strokeWidth={1} className="mb-2" />
                                <p className="text-sm">Ticket vacío</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {ticket.items.map((item) => (
                                    <div
                                        key={item.productId}
                                        className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-surface-50 group transition-colors"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-surface-900 truncate">{item.productName}</p>
                                            <p className="text-xs text-surface-400">{formatCurrency(item.unitPrice)} c/u</p>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => posStore.updateItemQuantity(item.productId, item.quantity - (item.isFractional ? 0.5 : 1))}
                                                className="w-7 h-7 rounded-lg bg-surface-100 text-surface-600 hover:bg-surface-200 flex items-center justify-center transition-colors"
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span className="w-10 text-center text-sm font-semibold">
                                                {item.isFractional ? item.quantity.toFixed(1) : item.quantity}
                                            </span>
                                            <button
                                                onClick={() => posStore.updateItemQuantity(item.productId, item.quantity + (item.isFractional ? 0.5 : 1))}
                                                className="w-7 h-7 rounded-lg bg-surface-100 text-surface-600 hover:bg-surface-200 flex items-center justify-center transition-colors"
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                        <p className="text-sm font-semibold text-surface-900 w-20 text-right">
                                            {formatCurrency(item.subtotal)}
                                        </p>
                                        <button
                                            onClick={() => posStore.removeItem(item.productId)}
                                            className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Totals */}
                    <div className="border-t border-surface-200 px-4 py-3 space-y-2 bg-surface-50/50">
                        <div className="flex justify-between text-sm text-surface-500">
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        {ticket?.paymentMethod === 'card' && posStore.paymentMultipliers.card !== 1 && (
                            <div className="flex justify-between text-sm text-amber-600">
                                <span>Recargo tarjeta</span>
                                <span>+{formatCurrency(total - subtotal)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-lg font-bold text-surface-900 pt-1 border-t border-surface-200">
                            <span>Total</span>
                            <span>{formatCurrency(total)}</span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="px-4 py-3 space-y-2 border-t border-surface-200">
                        <div className="flex gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                className="flex-1"
                                icon={ticket?.status === 'suspended' ? PlayCircle : PauseCircle}
                                onClick={() => {
                                    if (ticket?.status === 'suspended') {
                                        posStore.switchTicket(posStore.activeTicketIndex);
                                        // Simply reopen by creating a new approach - update status
                                        usePosStore.setState((state) => {
                                            const updatedTickets = [...state.tickets];
                                            updatedTickets[state.activeTicketIndex] = {
                                                ...updatedTickets[state.activeTicketIndex],
                                                status: 'open',
                                            };
                                            return { tickets: updatedTickets };
                                        });
                                    } else {
                                        posStore.suspendTicket();
                                    }
                                }}
                                disabled={!ticket || ticket.items.length === 0}
                            >
                                {ticket?.status === 'suspended' ? 'Reanudar' : 'Suspender'}
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => posStore.clearCurrentTicket()}
                                disabled={!ticket || ticket.items.length === 0}
                            >
                                Limpiar
                            </Button>
                        </div>
                        <Button
                            size="xl"
                            className="w-full"
                            onClick={() => setShowPayment(true)}
                            disabled={!ticket || ticket.items.length === 0 || ticket.status !== 'open'}
                        >
                            <Banknote size={22} />
                            COBRAR {formatCurrency(total)}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            <PaymentModal
                isOpen={showPayment}
                onClose={() => setShowPayment(false)}
                onConfirm={handlePayment}
                total={subtotal}
                posStore={posStore}
            />
        </div>
    );
}
