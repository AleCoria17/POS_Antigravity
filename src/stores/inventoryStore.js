import { create } from 'zustand';
import supabase from '../lib/supabaseClient';

const useInventoryStore = create((set, get) => ({
    products: [],
    categories: [],
    loadingProducts: false,
    loadingCategories: false,

    fetchProducts: async () => {
        set({ loadingProducts: true });
        const { data, error } = await supabase
            .from('products')
            .select('*, categories(name)')
            .order('name');
        if (!error) set({ products: data || [] });
        set({ loadingProducts: false });
        return { data, error };
    },

    fetchCategories: async () => {
        set({ loadingCategories: true });
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .order('name');
        if (!error) set({ categories: data || [] });
        set({ loadingCategories: false });
        return { data, error };
    },

    addProduct: async (product) => {
        const { data, error } = await supabase
            .from('products')
            .insert(product)
            .select('*, categories(name)')
            .single();
        if (!error && data) {
            set((state) => ({ products: [...state.products, data] }));
        }
        return { data, error };
    },

    updateProduct: async (id, updates) => {
        const { data, error } = await supabase
            .from('products')
            .update(updates)
            .eq('id', id)
            .select('*, categories(name)')
            .single();
        if (!error && data) {
            set((state) => ({
                products: state.products.map((p) => (p.id === id ? data : p)),
            }));
        }
        return { data, error };
    },

    deleteProduct: async (id) => {
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (!error) {
            set((state) => ({
                products: state.products.filter((p) => p.id !== id),
            }));
        }
        return { error };
    },

    addCategory: async (category) => {
        const { data, error } = await supabase
            .from('categories')
            .insert(category)
            .select()
            .single();
        if (!error && data) {
            set((state) => ({ categories: [...state.categories, data] }));
        }
        return { data, error };
    },

    updateCategory: async (id, updates) => {
        const { data, error } = await supabase
            .from('categories')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (!error && data) {
            set((state) => ({
                categories: state.categories.map((c) => (c.id === id ? data : c)),
            }));
        }
        return { data, error };
    },

    deleteCategory: async (id) => {
        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (!error) {
            set((state) => ({
                categories: state.categories.filter((c) => c.id !== id),
            }));
        }
        return { error };
    },

    getProductById: (id) => get().products.find((p) => p.id === id),

    getStockLevel: (product) => {
        if (!product) return 'normal';
        const ratio = Number(product.current_stock) / Math.max(Number(product.min_stock), 1);
        if (ratio <= 0) return 'critical';
        if (ratio <= 1) return 'warning';
        return 'normal';
    },
}));

export default useInventoryStore;
