import { create } from 'zustand';
import supabase from '../lib/supabaseClient';

const useAuthStore = create((set, get) => ({
    user: null,
    profile: null,
    loading: true,
    error: null,

    initialize: async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*, tenants(name)')
                    .eq('id', session.user.id)
                    .single();
                set({ user: session.user, profile, loading: false });
            } else {
                set({ user: null, profile: null, loading: false });
            }

            supabase.auth.onAuthStateChange(async (event, session) => {
                if (event === 'SIGNED_IN' && session?.user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*, tenants(name)')
                        .eq('id', session.user.id)
                        .single();
                    set({ user: session.user, profile });
                } else if (event === 'SIGNED_OUT') {
                    set({ user: null, profile: null });
                }
            });
        } catch (error) {
            set({ error: error.message, loading: false });
        }
    },

    login: async (email, password) => {
        set({ loading: true, error: null });
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            set({ error: error.message, loading: false });
            return { success: false, error: error.message };
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('*, tenants(name)')
            .eq('id', data.user.id)
            .single();
        set({ user: data.user, profile, loading: false });
        return { success: true };
    },

    register: async (email, password, fullName, businessName) => {
        set({ loading: true, error: null });
        try {
            const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
            if (authError) throw authError;

            const { data: tenant, error: tenantError } = await supabase
                .from('tenants')
                .insert({ name: businessName })
                .select()
                .single();
            if (tenantError) throw tenantError;

            const { error: profileError } = await supabase
                .from('profiles')
                .insert({
                    id: authData.user.id,
                    tenant_id: tenant.id,
                    role: 'admin',
                    full_name: fullName,
                });
            if (profileError) throw profileError;

            const { data: profile } = await supabase
                .from('profiles')
                .select('*, tenants(name)')
                .eq('id', authData.user.id)
                .single();

            set({ user: authData.user, profile, loading: false });
            return { success: true };
        } catch (error) {
            set({ error: error.message, loading: false });
            return { success: false, error: error.message };
        }
    },

    logout: async () => {
        await supabase.auth.signOut();
        set({ user: null, profile: null });
    },

    isAdmin: () => get().profile?.role === 'admin',
}));

export default useAuthStore;
