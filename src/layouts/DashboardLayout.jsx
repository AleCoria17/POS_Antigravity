import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    X,
    ChevronLeft,
    Wallet,
} from 'lucide-react';
import useAuthStore from '../stores/authStore';

const navigationItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/pos', label: 'Punto de Venta', icon: ShoppingCart },
    { to: '/inventario', label: 'Inventario', icon: Package },
    { to: '/caja', label: 'Caja', icon: Wallet },
    { to: '/reportes', label: 'Reportes', icon: BarChart3 },
    { to: '/configuracion', label: 'Configuración', icon: Settings },
];

export default function DashboardLayout() {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { profile, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center gap-3 px-4 py-5 border-b border-brand-800/30">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                    <ShoppingCart size={20} className="text-white" />
                </div>
                {!collapsed && (
                    <div className="animate-fade-in">
                        <h1 className="text-base font-bold text-white tracking-tight">POS SaaS</h1>
                        <p className="text-[10px] text-brand-300 truncate max-w-[140px]">
                            {profile?.tenants?.name || 'Mi Negocio'}
                        </p>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navigationItems.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
              ${isActive
                                ? 'bg-white/15 text-white shadow-sm'
                                : 'text-brand-200 hover:bg-white/10 hover:text-white'
                            }
              ${collapsed ? 'justify-center' : ''}`
                        }
                    >
                        <item.icon size={20} className="flex-shrink-0" />
                        {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                ))}
            </nav>

            {/* User Info */}
            <div className="px-3 py-4 border-t border-brand-800/30">
                {!collapsed && (
                    <div className="flex items-center gap-3 px-3 py-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0 animate-fade-in">
                            <p className="text-sm font-medium text-white truncate">{profile?.full_name || 'Usuario'}</p>
                            <p className="text-[10px] text-brand-300 capitalize">{profile?.role || 'admin'}</p>
                        </div>
                    </div>
                )}
                <button
                    onClick={handleLogout}
                    className={`
            flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium
            text-brand-200 hover:bg-red-500/20 hover:text-red-300 transition-all duration-150
            ${collapsed ? 'justify-center' : ''}
          `}
                >
                    <LogOut size={18} />
                    {!collapsed && <span>Cerrar Sesión</span>}
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-surface-50">
            {/* Desktop Sidebar */}
            <aside
                className={`
          hidden lg:flex flex-col flex-shrink-0 bg-gradient-to-b from-brand-900 via-brand-950 to-surface-950
          transition-all duration-300 ease-in-out relative
          ${collapsed ? 'w-[72px]' : 'w-64'}
        `}
            >
                <SidebarContent />
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="absolute -right-3 top-8 w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-md hover:bg-brand-500 transition-colors z-10"
                >
                    <ChevronLeft size={14} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
                </button>
            </aside>

            {/* Mobile Sidebar Overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Mobile Sidebar */}
            <aside
                className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-brand-900 via-brand-950 to-surface-950
          transform transition-transform duration-300 ease-in-out lg:hidden
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
            >
                <SidebarContent />
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Mobile Header */}
                <header className="flex items-center gap-4 px-4 py-3 bg-white border-b border-surface-200 lg:hidden">
                    <button
                        onClick={() => setMobileOpen(true)}
                        className="p-2 rounded-lg hover:bg-surface-100 text-surface-600"
                    >
                        <Menu size={20} />
                    </button>
                    <h1 className="text-base font-semibold text-surface-900">POS SaaS</h1>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
