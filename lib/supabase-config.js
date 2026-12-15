// Fill these with the project's Supabase URL and publishable (anon) key.
// The publishable key is intended for browser use; database access must be protected by the included RLS migration.
export const SUPABASE_URL = '';
export const SUPABASE_PUBLISHABLE_KEY = '';
export const supabaseConfigured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) && SUPABASE_PUBLISHABLE_KEY.length > 30;

