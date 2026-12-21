-- shows kan læses af alle, så is_show_owner behøver ikke SECURITY DEFINER.
-- (Fjerner Supabase-advarslen om SECURITY DEFINER-funktioner i det offentlige API.)
alter function public.is_show_owner(text) security invoker;
