# G-Know

Une page de culture générale à ouvrir chaque jour : 10 rubriques courtes, avec leurs sources.

- `docs/` : la page publiée. L'édition du jour est dans `docs/edition.json`.
- `PROMPT-edition.md` : la consigne pour rédiger l'édition.

## En local

    node scripts/serveur.mjs

Puis ouvrir http://localhost:4173.

## Vérifier

    node scripts/verifier.mjs
    node --test tests/edition.test.mjs

## Mise en ligne (GitHub Pages)

Dans le dépôt : **Settings → Pages → Deploy from a branch**, branche `main`, dossier `/docs`.
