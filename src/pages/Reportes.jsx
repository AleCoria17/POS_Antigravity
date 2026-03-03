import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Calendar, Download, TrendingUp } from 'lucide-react';
import supabase from '../lib/supabaseClient';
import Button from '../components/ui/Button';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Reportes() {
    const [salesData, setSalesData] = useState([]);
    const [paymentData, setPaymentData] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [period, setPeriod] = useState('week');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadReportData();
    }, [period]);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    const loadReportData = async () => {
        setLoading(true);
        const daysBack = period === 'week' ? 7 : period === 'month' ? 30 : 90;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysBack);

        const { data: sales } = await supabase
            .from('sales')
            .select('total_amount, payment_method, created_at')
            .gte('created_at', startDate.toISOString())
            .order('created_at');

        // Build daily sales data
        const dailyMap = {};
        for (let i = daysBack - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
            dailyMap[key] = 0;
        }
        (sales || []).forEach((s) => {
            const key = new Date(s.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
            if (dailyMap[key] !== undefined) dailyMap[key] += Number(s.total_amount);
        });
        setSalesData(Object.entries(dailyMap).map(([fecha, total]) => ({ fecha, total })));

        // Payment distribution
        const methodLabels = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };
        const payMap = {};
        (sales || []).forEach((s) => {
            const label = methodLabels[s.payment_method] || s.payment_method;
            payMap[label] = (payMap[label] || 0) + Number(s.total_amount);
        });
        setPaymentData(Object.entries(payMap).map(([name, value]) => ({ name, value })));

        // Top products
        const { data: saleItems } = await supabase
            .from('sale_items')
            .select('product_id, quantity, subtotal, products(name)');
        const productMap = {};
        (saleItems || []).forEach((item) => {
            const name = item.products?.name || 'Desconocido';
            if (!productMap[name]) productMap[name] = { name, cantidad: 0, recaudacion: 0 };
            productMap[name].cantidad += Number(item.quantity);
            productMap[name].recaudacion += Number(item.subtotal);
        });
        setTopProducts(Object.values(productMap).sort((a, b) => b.recaudacion - a.recaudacion).slice(0, 10));

        setLoading(false);
    };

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
                    <h1 className="text-2xl font-bold text-surface-900">Reportes</h1>
                    <p className="text-surface-500 text-sm mt-1">Análisis de ventas y rendimiento</p>
                </div>
                <div className="flex gap-2">
                    {[
                        { key: 'week', label: '7 días' },
                        { key: 'month', label: '30 días' },
                        { key: 'quarter', label: '90 días' },
                    ].map((p) => (
                        <button
                            key={p.key}
                            onClick={() => setPeriod(p.key)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors
                ${period === p.key ? 'bg-brand-600 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'}`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Sales Line Chart */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-4 flex items-center gap-2">
                        <TrendingUp size={18} className="text-brand-500" />
                        Ventas Brutas
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={salesData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="fecha" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
                            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                                formatter={(val) => [formatCurrency(val), 'Ventas']}
                            />
                            <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2.5} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Payment Pie Chart */}
                <div className="bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-4">Distribución de Pagos</h3>
                    {paymentData.length > 0 ? (
                        <>
                            <ResponsiveContainer width="100%" height={220}>
                                <PieChart>
                                    <Pie data={paymentData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                                        {paymentData.map((_, i) => (
                                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(val) => formatCurrency(val)} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="space-y-2 mt-4">
                                {paymentData.map((item, i) => (
                                    <div key={item.name} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                            <span className="text-surface-600">{item.name}</span>
                                        </div>
                                        <span className="font-semibold text-surface-900">{formatCurrency(item.value)}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-[220px] text-surface-400 text-sm">Sin datos</div>
                    )}
                </div>
            </div>

            {/* Top Products Table */}
            <div className="bg-white rounded-xl border border-surface-200 p-6">
                <h3 className="text-base font-semibold text-surface-900 mb-4">Top 10 Productos</h3>
                {topProducts.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-surface-200">
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">#</th>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">Producto</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Cantidad</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Recaudación</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {topProducts.map((p, i) => (
                                    <tr key={p.name} className="hover:bg-surface-50 transition-colors">
                                        <td className="py-3 px-4 text-surface-400">{i + 1}</td>
                                        <td className="py-3 px-4 font-medium text-surface-900">{p.name}</td>
                                        <td className="py-3 px-4 text-right text-surface-600">{p.cantidad}</td>
                                        <td className="py-3 px-4 text-right font-semibold text-surface-900">{formatCurrency(p.recaudacion)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center text-surface-400 py-8">No hay datos de ventas aún</p>
                )}
            </div>
        </div>
    );
}
