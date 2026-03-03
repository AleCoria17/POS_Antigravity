import React, { useEffect, useState } from 'react';
import { TrendingUp, Package, ShoppingCart, DollarSign, ArrowUp, ArrowDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import supabase from '../lib/supabaseClient';
import useAuthStore from '../stores/authStore';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function StatCard({ title, value, icon: Icon, trend, trendValue, color }) {
    return (
        <div className="bg-white rounded-xl border border-surface-200 p-6 card-hover">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-surface-500">{title}</p>
                    <p className="text-2xl font-bold text-surface-900 mt-1">{value}</p>
                    {trend && (
                        <div className={`flex items-center gap-1 mt-2 text-xs font-semibold ${trend === 'up' ? 'text-emerald-600' : 'text-red-500'}`}>
                            {trend === 'up' ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                            <span>{trendValue}</span>
                        </div>
                    )}
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                    <Icon size={22} className="text-white" />
                </div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { profile } = useAuthStore();
    const [stats, setStats] = useState({ totalSales: 0, totalProducts: 0, todaySales: 0, lowStock: 0 });
    const [salesByDay, setSalesByDay] = useState([]);
    const [paymentDist, setPaymentDist] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const [salesRes, productsRes, todayRes, lowStockRes] = await Promise.all([
                supabase.from('sales').select('total_amount, payment_method, created_at'),
                supabase.from('products').select('id'),
                supabase.from('sales').select('total_amount').gte('created_at', today.toISOString()),
                supabase.from('products').select('id').lte('current_stock', 0),
            ]);

            const sales = salesRes.data || [];
            const totalSalesAmount = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
            const todaySalesAmount = (todayRes.data || []).reduce((sum, s) => sum + Number(s.total_amount), 0);

            setStats({
                totalSales: totalSalesAmount,
                totalProducts: (productsRes.data || []).length,
                todaySales: todaySalesAmount,
                lowStock: (lowStockRes.data || []).length,
            });

            // Sales by day (last 7 days)
            const days = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dayStr = date.toLocaleDateString('es', { weekday: 'short' });
                const dayStart = new Date(date);
                dayStart.setHours(0, 0, 0, 0);
                const dayEnd = new Date(date);
                dayEnd.setHours(23, 59, 59, 999);
                const dayTotal = sales
                    .filter((s) => new Date(s.created_at) >= dayStart && new Date(s.created_at) <= dayEnd)
                    .reduce((sum, s) => sum + Number(s.total_amount), 0);
                days.push({ name: dayStr, ventas: dayTotal });
            }
            setSalesByDay(days);

            // Payment distribution
            const paymentMap = {};
            const methodLabels = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };
            sales.forEach((s) => {
                const label = methodLabels[s.payment_method] || s.payment_method;
                paymentMap[label] = (paymentMap[label] || 0) + Number(s.total_amount);
            });
            setPaymentDist(Object.entries(paymentMap).map(([name, value]) => ({ name, value })));

            // Top products
            const { data: saleItems } = await supabase
                .from('sale_items')
                .select('product_id, quantity, subtotal, products(name)');
            const productMap = {};
            (saleItems || []).forEach((item) => {
                const name = item.products?.name || 'Desconocido';
                if (!productMap[name]) productMap[name] = { name, quantity: 0, revenue: 0 };
                productMap[name].quantity += Number(item.quantity);
                productMap[name].revenue += Number(item.subtotal);
            });
            setTopProducts(
                Object.values(productMap)
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 5)
            );
        } catch (err) {
            console.error('Dashboard load error:', err);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8 animate-fade-in">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-surface-900">
                    ¡Hola, {profile?.full_name?.split(' ')[0] || 'Usuario'}! 👋
                </h1>
                <p className="text-surface-500 mt-1">Aquí tienes el resumen de tu negocio</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatCard title="Ventas Totales" value={formatCurrency(stats.totalSales)} icon={DollarSign} color="bg-brand-600" />
                <StatCard title="Ventas Hoy" value={formatCurrency(stats.todaySales)} icon={TrendingUp} color="bg-emerald-500" />
                <StatCard title="Productos" value={stats.totalProducts} icon={Package} color="bg-amber-500" />
                <StatCard title="Stock Bajo" value={stats.lowStock} icon={ShoppingCart} color="bg-red-500" />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Sales Chart */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-4">Ventas Últimos 7 Días</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={salesByDay}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                formatter={(val) => [formatCurrency(val), 'Ventas']}
                            />
                            <Bar dataKey="ventas" fill="#6366f1" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Payment Pie Chart */}
                <div className="bg-white rounded-xl border border-surface-200 p-6">
                    <h3 className="text-base font-semibold text-surface-900 mb-4">Métodos de Pago</h3>
                    {paymentDist.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie data={paymentDist} cx="50%" cy="50%" outerRadius={90} innerRadius={55} dataKey="value" paddingAngle={3}>
                                    {paymentDist.map((_, index) => (
                                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(val) => formatCurrency(val)} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-[280px] text-surface-400 text-sm">
                            Sin datos de ventas aún
                        </div>
                    )}
                    <div className="flex flex-wrap gap-3 mt-2">
                        {paymentDist.map((item, i) => (
                            <div key={item.name} className="flex items-center gap-1.5 text-xs">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                <span className="text-surface-600">{item.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Top Products */}
            <div className="bg-white rounded-xl border border-surface-200 p-6">
                <h3 className="text-base font-semibold text-surface-900 mb-4">Top Productos</h3>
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
                            <tbody>
                                {topProducts.map((product, i) => (
                                    <tr key={product.name} className="border-b border-surface-100 hover:bg-surface-50 transition-colors">
                                        <td className="py-3 px-4 text-surface-400">{i + 1}</td>
                                        <td className="py-3 px-4 font-medium text-surface-900">{product.name}</td>
                                        <td className="py-3 px-4 text-right text-surface-600">{product.quantity}</td>
                                        <td className="py-3 px-4 text-right font-semibold text-surface-900">{formatCurrency(product.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center text-surface-400 py-8">Realiza ventas para ver los productos más vendidos</p>
                )}
            </div>
        </div>
    );
}
