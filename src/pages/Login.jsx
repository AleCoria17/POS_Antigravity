import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ShoppingCart } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, loading, error } = useAuthStore();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const result = await login(email, password);
        if (result.success) navigate('/dashboard');
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1)_0%,transparent_50%)]" />
                <div className="relative z-10 flex flex-col justify-center px-16">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center mb-8">
                        <ShoppingCart size={32} className="text-white" />
                    </div>
                    <h1 className="text-5xl font-extrabold text-white mb-4 leading-tight">
                        POS SaaS
                    </h1>
                    <p className="text-xl text-brand-200 leading-relaxed max-w-md">
                        Sistema integral de punto de venta e inventario para tu negocio.
                    </p>
                    <div className="mt-12 grid grid-cols-3 gap-4">
                        {['Inventario', 'Ventas', 'Reportes'].map((feature) => (
                            <div key={feature} className="bg-white/10 backdrop-blur rounded-xl py-3 px-4 text-center">
                                <p className="text-sm font-semibold text-white">{feature}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className="flex-1 flex items-center justify-center px-6 py-12 bg-surface-50">
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
                            <ShoppingCart size={20} className="text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-surface-900">POS SaaS</h1>
                    </div>

                    <h2 className="text-2xl font-bold text-surface-900 mb-2">Iniciar Sesión</h2>
                    <p className="text-surface-500 mb-8">Ingresa tus credenciales para acceder al sistema</p>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 animate-fade-in">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <Input
                            label="Correo electrónico"
                            type="email"
                            icon={Mail}
                            placeholder="tu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                        <Input
                            label="Contraseña"
                            type="password"
                            icon={Lock}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <Button type="submit" className="w-full" size="lg" loading={loading}>
                            Iniciar Sesión
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-surface-500">
                        ¿No tienes cuenta?{' '}
                        <Link to="/register" className="text-brand-600 font-semibold hover:text-brand-700">
                            Regístrate gratis
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
