-- L'onglet Admin : tous les chiffres en un appel, pour les seuls joueurs inscrits dans « interne.createurs »
-- (voir notifications.sql). Pour tous les autres, les deux fonctions ne disent rien.
create function public.est_createur(p_jeton text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from interne.createurs where joueur_id = interne.moi(p_jeton))
$$;

create function public.tableau_de_bord(p_jeton text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := interne.moi(p_jeton);
  v_jour date := interne.aujourdhui();
begin
  if v_id is null or not exists (select 1 from interne.createurs where joueur_id = v_id) then return null; end if;
  return json_build_object(
    'jour', v_jour,
    'chiffres', json_build_object(
      'joueurs', (select count(*) from public.joueurs),
      'nouveaux7', (select count(*) from public.joueurs where (inscrit_le at time zone 'Europe/Paris')::date > v_jour - 7),
      'actifs', (select count(*) from interne.visites where jour = v_jour),
      'actifsHier', (select count(*) from interne.visites where jour = v_jour - 1),
      'actifs7', (select count(distinct joueur_id) from interne.visites where jour > v_jour - 7),
      'actifs30', (select count(distinct joueur_id) from interne.visites where jour > v_jour - 30),
      'quiz', (select count(*) from public.scores where jour = v_jour),
      'quizTotal', (select count(*) from public.scores),
      'reussite', (select round(100.0 * sum(points) / sum(sur)) from public.scores),
      -- Parmi les inscrits d'avant aujourd'hui, ceux qui sont revenus au moins un autre jour.
      'anciens', (select count(*) from public.joueurs where (inscrit_le at time zone 'Europe/Paris')::date < v_jour),
      'revenus', (select count(*) from public.joueurs where (inscrit_le at time zone 'Europe/Paris')::date < v_jour and jours_ouverts > 1),
      'notifs', (select count(distinct joueur_id) from public.abonnements),
      'groupes', (select count(*) from public.groupes),
      'enGroupe', (select count(distinct joueur_id) from public.membres),
      'avis', (select count(*) from public.avis),
      'note', (select round(avg(note), 1) from public.avis)
    ),
    -- Un point par jour, sur 90 jours.
    'jours', (
      select json_agg(json_build_object(
        'jour', d.jour,
        'actifs', (select count(*) from interne.visites v where v.jour = d.jour),
        'inscrits', (select count(*) from public.joueurs j where (j.inscrit_le at time zone 'Europe/Paris')::date <= d.jour),
        'quiz', (select count(*) from public.scores s where s.jour = d.jour)
      ) order by d.jour)
      from (select v_jour - n as jour from generate_series(0, 89) n) d),
    'types', (
      select json_agg(json_build_object('id', x.id, 'nb', (select count(distinct a.joueur_id) from public.abonnements a where x.id = any (a.types))))
      from unnest(array['infos', 'classement', 'recap']) x(id)),
    'joueurs', (
      select json_agg(json_build_object(
        'prenom', j.prenom, 'nom', j.nom, 'moi', j.id = v_id,
        'inscrit', j.inscrit_le, 'vu', j.derniere_visite, 'jours', j.jours_ouverts,
        'quiz', s.quiz, 'points', s.points, 'sur', s.sur,
        'heure', (select to_char(min(a.heure), 'HH24:MI') from public.abonnements a where a.joueur_id = j.id),
        'groupes', (select count(*) from public.membres m where m.joueur_id = j.id),
        'visites', (select coalesce(json_agg(v.jour), '[]'::json) from interne.visites v where v.joueur_id = j.id and v.jour > v_jour - 14)
      ) order by j.derniere_visite desc)
      from public.joueurs j
      cross join lateral (
        select count(*) as quiz, coalesce(sum(points), 0) as points, coalesce(sum(sur), 0) as sur
        from public.scores where joueur_id = j.id) s),
    'avis', (
      select coalesce(json_agg(x), '[]'::json)
      from (select a.envoye_le as le, a.note, a.sujet, a.texte, j.prenom, j.nom
            from public.avis a join public.joueurs j on j.id = a.joueur_id
            order by a.envoye_le desc limit 30) x)
  );
end $$;

revoke execute on function public.est_createur(text), public.tableau_de_bord(text) from public, anon, authenticated;
grant execute on function public.est_createur(text), public.tableau_de_bord(text) to anon;
