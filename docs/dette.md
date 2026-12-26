# Ce qui attend Eden

Les points relevés en passant, hors du périmètre de la session qui les a trouvés. Rien ici n'est urgent ni cassé : ce sont des choses à nettoyer quand le moment s'y prête.

| Trouvé le | Quoi | Où | Pourquoi ça attend |
|---|---|---|---|
| 26 décembre 2026 | Un mock Vitest pointe sur `@/contexts/RdvContext`, module supprimé avec le reste du module de rendez-vous. Le test passe, parce qu'un `vi.mock` avec fabrique n'a pas besoin du module tant que personne ne l'importe : c'est du code mort, pas une panne. | `src/pages/catalogue/__tests__/FicheProduitPage.test.tsx:36-38` | Trouvé pendant l'inventaire des règles métier. Toucher à un test pendant un travail de documentation aurait mélangé 2 sujets dans la même branche. |
