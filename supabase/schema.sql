-- Base de G-Know (projet Supabase « g-know ») : inscriptions, activité, scores et groupes.
-- Aucune table n'est lisible ni modifiable avec la clé publique de l'application : tout passe par
-- les fonctions ci-dessous, et chaque appareil ne peut agir que pour lui, grâce à son secret.
-- Pour suivre l'activité : Table Editor > « activite » dans le tableau de bord Supabase.

create table public.joueurs (
  id uuid primary key default gen_random_uuid(),
  jeton_hache text not null unique,
  prenom text not null check (char_length(prenom) between 1 and 40),
  nom text not null check (char_length(nom) between 1 and 40),
  inscrit_le timestamptz not null default now(),
  derniere_visite timestamptz not null default now(),
  dernier_jour date not null default (now() at time zone 'Europe/Paris')::date,
  jours_ouverts int not null default 1
);

create table public.scores (
  joueur_id uuid not null references public.joueurs on delete cascade,
  jour date not null,
  points smallint not null,
  sur smallint not null check (sur between 1 and 5),
  primary key (joueur_id, jour),
  check (points between 0 and sur)
);

create table public.groupes (
  code text primary key,
  createur_id uuid references public.joueurs on delete set null,
  cree_le timestamptz not null default now()
);

create table public.membres (
  code text not null references public.groupes on delete cascade,
  joueur_id uuid not null references public.joueurs on delete cascade,
  rejoint_le timestamptz not null default now(),
  primary key (code, joueur_id)
);

create index on public.membres (joueur_id);
create index on public.groupes (createur_id);

alter table public.joueurs enable row level security;
alter table public.scores enable row level security;
alter table public.groupes enable row level security;
alter table public.membres enable row level security;
revoke all on public.joueurs, public.scores, public.groupes, public.membres from anon, authenticated;

create view public.activite with (security_invoker = true) as
  select j.prenom, j.nom, j.inscrit_le, j.derniere_visite, j.jours_ouverts,
         count(s.jour) as quiz_joues, coalesce(sum(s.points), 0) as points
  from public.joueurs j
  left join public.scores s on s.joueur_id = j.id
  group by j.id
  order by j.derniere_visite desc;
revoke all on public.activite from anon, authenticated;

-- Hors de l'API : retrouve le joueur à partir du secret de son appareil.
create schema interne;
create function interne.moi(p_jeton text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.joueurs where jeton_hache = encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex')
$$;

create function interne.aujourdhui() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Paris')::date $$;

create function public.inscrire(p_jeton text, p_prenom text, p_nom text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_hache text := encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex');
begin
  if coalesce(length(p_jeton), 0) not between 30 and 100 then raise exception 'jeton invalide'; end if;
  -- Garde-fou : la clé est publique, on borne le nombre d'inscriptions.
  if interne.moi(p_jeton) is null and (select count(*) from public.joueurs) >= 300 then raise exception 'complet'; end if;
  insert into public.joueurs (jeton_hache, prenom, nom) values (v_hache, btrim(p_prenom), btrim(p_nom))
  on conflict (jeton_hache) do update set prenom = excluded.prenom, nom = excluded.nom;
end $$;

-- Rend faux quand l'appareil n'est pas (ou plus) inscrit.
create function public.visite(p_jeton text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.joueurs
  set derniere_visite = now(),
      jours_ouverts = jours_ouverts + case when dernier_jour < interne.aujourdhui() then 1 else 0 end,
      dernier_jour = interne.aujourdhui()
  where id = interne.moi(p_jeton);
  return found;
end $$;

-- Un seul score par jour : le premier compte.
create function public.noter_score(p_jeton text, p_jour date, p_points int, p_sur int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := interne.moi(p_jeton);
begin
  if v_id is null then return false; end if;
  if p_jour between interne.aujourdhui() - 7 and interne.aujourdhui() + 1 then
    insert into public.scores (joueur_id, jour, points, sur) values (v_id, p_jour, p_points, p_sur)
    on conflict (joueur_id, jour) do nothing;
  end if;
  return true;
end $$;

create function public.creer_groupe(p_jeton text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := interne.moi(p_jeton);
  v_code text;
begin
  if v_id is null then raise exception 'inconnu'; end if;
  if (select count(*) from public.groupes where createur_id = v_id) >= 10 then raise exception 'trop de groupes'; end if;
  loop
    -- Sans les lettres et chiffres qu'on confond (I, L, O, 0, 1).
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(u.o, i) % 31, 1), '' order by i)
    into v_code
    from (select uuid_send(gen_random_uuid()) as o) u, generate_series(0, 5) i;
    insert into public.groupes (code, createur_id) values (v_code, v_id) on conflict do nothing;
    exit when found;
  end loop;
  insert into public.membres (code, joueur_id) values (v_code, v_id);
  return v_code;
end $$;

create function public.rejoindre_groupe(p_jeton text, p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := interne.moi(p_jeton);
  v_code text := upper(regexp_replace(p_code, '\s', '', 'g'));
begin
  if v_id is null then raise exception 'inconnu'; end if;
  if not exists (select 1 from public.groupes where code = v_code) then return false; end if;
  if (select count(*) from public.membres where code = v_code and joueur_id <> v_id) >= 30 then raise exception 'groupe plein'; end if;
  insert into public.membres (code, joueur_id) values (v_code, v_id) on conflict do nothing;
  return true;
end $$;

create function public.quitter_groupe(p_jeton text, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.membres where code = p_code and joueur_id = interne.moi(p_jeton);
  delete from public.groupes g where g.code = p_code and not exists (select 1 from public.membres m where m.code = g.code);
end $$;

-- Les autres membres ne voient que le prénom et l'initiale du nom.
-- Le total compte depuis la création du groupe, pour que chacun parte du même jour.
create function public.mes_groupes(p_jeton text, p_jour date) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('code', g.code, 'membres', (
    select json_agg(x order by x.total desc, x.jour desc nulls last, x.nom)
    from (
      select j.prenom || ' ' || upper(left(j.nom, 1)) || '.' as nom,
             j.id = m.joueur_id as moi,
             (select s.points from public.scores s where s.joueur_id = j.id and s.jour = p_jour) as jour,
             (select coalesce(sum(s.points), 0) from public.scores s
              where s.joueur_id = j.id and s.jour >= (g.cree_le at time zone 'Europe/Paris')::date) as total
      from public.membres autres
      join public.joueurs j on j.id = autres.joueur_id
      where autres.code = g.code
    ) x
  )) order by g.cree_le), '[]'::json)
  from public.membres m
  join public.groupes g on g.code = m.code
  where m.joueur_id = interne.moi(p_jeton)
$$;

-- Efface tout ce qui concerne l'appareil : identité, scores et places dans les groupes.
create function public.supprimer_moi(p_jeton text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.joueurs where id = interne.moi(p_jeton);
  delete from public.groupes g where not exists (select 1 from public.membres m where m.code = g.code);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.inscrire(text, text, text),
  public.visite(text),
  public.noter_score(text, date, int, int),
  public.creer_groupe(text),
  public.rejoindre_groupe(text, text),
  public.quitter_groupe(text, text),
  public.mes_groupes(text, date),
  public.supprimer_moi(text)
to anon;
