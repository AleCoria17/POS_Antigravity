import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
        'Faltan variables de entorno de Supabase. Copia .env.example a .env y completa los valores.'
    );
}

/**
 * Wrapper around Supabase client.
 * Single point of change if the BaaS provider changes.
 */
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default supabase;
