-- Nye Supabase-projekter giver ikke automatisk browser-rollerne adgang til tabeller,
-- der er oprettet med SQL. RLS-reglerne i 0001 bestemmer stadig, HVAD hver rolle må;
-- disse GRANTs giver blot lov til at bruge tabellerne overhovedet.

grant usage on schema public to anon, authenticated;

-- Alle (også den anonyme deltagerskærm) må læse.
grant select on public.shows, public.teams, public.score_events, public.live_state to anon, authenticated;

-- Kun indloggede må skrive (RLS begrænser det yderligere til showets ejer).
grant insert, update, delete on public.shows, public.teams, public.live_state to authenticated;
grant insert, delete on public.score_events to authenticated;  -- ingen UPDATE: historikken ændres aldrig

grant execute on function public.is_show_owner(text) to anon, authenticated;
