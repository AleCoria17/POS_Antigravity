import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Store, ShoppingCart } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function Register() {
    const [form, setForm] = useState({ email: '', password: '', fullName: '', businessName: '' });
    const { register, loading, error } = useAuthStore();
    const navigate = useNavigate();

    const updateField = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        const result = await register(form.email, form.password, form.fullName, form.businessName);
        if (result.success) navigate('/dashboard');
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.1)_0%,transparent_50%)]" />
                <div className="relative z-10 flex flex-col justify-center px-16">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center mb-8">
                        <ShoppingCart size={32} className="text-white" />
                    </div>
                    <h1 className="text-5xl font-extrabold text-white mb-4 leading-tight">
                        Comienza hoy
                    </h1>
                    <p className="text-xl text-brand-200 leading-relaxed max-w-md">
                        Crea tu cuenta y empieza a gestionar tu negocio de forma inteligente.
                    </p>
                </div>
            </div>

            {/* Right Panel */}
            <div className="flex-1 flex items-center justify-center px-6 py-12 bg-surface-50">
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
                            <ShoppingCart size={20} className="text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-surface-900">POS SaaS</h1>
                    </div>

                    <h2 className="text-2xl font-bold text-surface-900 mb-2">Crear Cuenta</h2>
                    <p className="text-surface-500 mb-8">Registra tu negocio en minutos</p>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 animate-fade-in">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <Input
                            label="Nombre completo"
                            icon={User}
                            placeholder="Juan Pérez"
                            value={form.fullName}
                            onChange={updateField('fullName')}
                            required
                        />
                        <Input
                            label="Nombre del negocio"
                            icon={Store}
                            placeholder="Mi Tienda"
                            value={form.businessName}
                            onChange={updateField('businessName')}
                            required
                        />
                        <Input
                            label="Correo electrónico"
                            type="email"
                            icon={Mail}
                            placeholder="tu@email.com"
                            value={form.email}
                            onChange={updateField('email')}
                            required
                        />
                        <Input
                            label="Contraseña"
                            type="password"
                            icon={Lock}
                            placeholder="Mínimo 6 caracteres"
                            value={form.password}
                            onChange={updateField('password')}
                            minLength={6}
                            required
                        />
                        <Button type="submit" className="w-full" size="lg" loading={loading}>
                            Crear Cuenta
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-surface-500">
                        ¿Ya tienes cuenta?{' '}
                        <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700">
                            Inicia sesión
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
