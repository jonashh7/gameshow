-- Holdtilmelding fra telefonen via QR-koden på venteskærmen.
-- Gæster er ikke logget ind. De må kun oprette hold gennem join_team, som tjekker alt,
-- og kun mens tilmeldingen er åben, og showet ikke er live. Selve tabellen er stadig lukket.
-- Billedet gemmes nedskaleret i photo_url, så gæster ikke skal have adgang til Storage.

alter table public.live_state add column if not exists signup_open boolean not null default true;

create or replace function public.join_team(p_show_id text, p_id uuid, p_name text, p_color text, p_photo text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_name  text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_color text := lower(coalesce(p_color, ''));
  v_live  public.live_state;
begin
  -- Låsen gør, at to hold ikke kan snuppe samme farve eller den sidste plads samtidig.
  select * into v_live from public.live_state where show_id = p_show_id for update;
  if not found then raise exception 'Quizzen findes ikke.'; end if;

  -- Samme id igen = telefonen prøvede igen efter et svar, der gik tabt.
  if exists (select 1 from public.teams where id = p_id and show_id = p_show_id) then return; end if;

  if v_live.is_live or not v_live.signup_open then raise exception 'Tilmeldingen er lukket.'; end if;
  if char_length(v_name) not between 1 and 24 then raise exception 'Holdnavnet skal være på 1 til 24 tegn.'; end if;
  if v_color !~ '^#[0-9a-f]{6}$' then raise exception 'Vælg en farve.'; end if;
  if p_photo is not null and (char_length(p_photo) > 200000 or p_photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$') then
    raise exception 'Billedet kan ikke bruges. Prøv et andet.';
  end if;
  if (select count(*) from public.teams where show_id = p_show_id) >= 8 then raise exception 'Der er ikke plads til flere hold.'; end if;
  if exists (select 1 from public.teams where show_id = p_show_id and lower(name) = lower(v_name)) then
    raise exception 'Der er allerede et hold med det navn.';
  end if;
  if exists (select 1 from public.teams where show_id = p_show_id and lower(color) = v_color) then
    raise exception 'Farven er lige blevet taget. Vælg en anden.';
  end if;

  insert into public.teams (id, show_id, name, color, photo_url, sort)
  values (p_id, p_show_id, v_name, v_color, p_photo,
          (select coalesce(max(sort) + 1, 0) from public.teams where show_id = p_show_id));
end
$$;

revoke all on function public.join_team(text, uuid, text, text, text) from public;
grant execute on function public.join_team(text, uuid, text, text, text) to anon, authenticated;
