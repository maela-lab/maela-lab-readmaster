# Checklist de tests manuels — ReadMaster

A effectuer avant chaque mise en ligne. Tester sur Chrome (desktop + mobile) et Firefox.

## 1. Installation et lancement

- [ ] `npm install` s'exécute sans erreur
- [ ] `npm run build` compile sans erreur ni warning TypeScript
- [ ] `npm run dev` démarre le serveur sur le port 5173
- [ ] L'application s'affiche correctement sur desktop (1920x1080)
- [ ] L'application s'affiche correctement sur mobile (375x812, iPhone)
- [ ] Le service worker s'enregistre (onglet Application > Service Workers dans DevTools)
- [ ] Le bouton "Installer" PWA apparaît (Chrome desktop)

## 2. Import de documents (Module 1)

- [ ] Import d'un fichier TXT : texte affiché, nombre de mots correct
- [ ] Import d'un fichier PDF : texte extrait, chapitres détectés si présents
- [ ] Import d'un fichier DOCX : texte extrait correctement
- [ ] Import d'un fichier EPUB : texte et chapitres extraits
- [ ] Coller du texte brut : fonctionne, document créé
- [ ] Fichier corrompu ou vide : message d'erreur clair, pas de crash
- [ ] Fichier volumineux (>1 Mo) : import sans gel de l'UI
- [ ] Les métadonnées s'affichent : mots, pages, temps estimé, lisibilité

## 3. Bibliothèque (Module 1)

- [ ] Les documents importés apparaissent sous forme de cartes
- [ ] La recherche filtre les documents par titre
- [ ] Supprimer un document fonctionne (avec confirmation)
- [ ] Marquer un document comme favori fonctionne
- [ ] Cliquer sur un document ouvre le lecteur

## 4. Lecture guidée (Modules 2-3)

- [ ] Le texte s'affiche dans le lecteur
- [ ] Boutons Start/Pause/Stop fonctionnent
- [ ] Le surlignage dynamique avance mot par mot
- [ ] Le curseur de vitesse change la vitesse en temps réel (100-500 MPM)
- [ ] Les mots lus passent en gris, le mot courant en jaune
- [ ] La navigation par page fonctionne (page précédente/suivante)
- [ ] La table des matières navigue au bon chapitre

## 5. Mode Pacer (Module 4)

- [ ] Le guide visuel (ligne/surligneur/pointeur) s'anime correctement
- [ ] Le changement de type de guide est immédiat
- [ ] La couleur et l'épaisseur sont personnalisables
- [ ] La vitesse du Pacer suit le réglage MPM

## 6. Mode RSVP (Module 5)

- [ ] Un mot s'affiche au centre de l'écran
- [ ] Le réglage 1/2/3 mots par flash fonctionne
- [ ] Le fond clair/sombre change instantanément
- [ ] La vitesse est réglable jusqu'à 1000 MPM
- [ ] Le compteur de progression (mot X/N) est correct

## 7. Chunking (Module 6)

- [ ] Le texte est découpé en blocs sémantiques visuellement distincts
- [ ] Le réglage de taille max (2-5) change le découpage
- [ ] Le mode séparateur et le mode surligneur fonctionnent
- [ ] Le chunking fonctionne aussi en RSVP (groupes de mots)

## 8. Anti-régression (Module 7)

- [ ] Le texte déjà lu s'estompe progressivement
- [ ] L'effet de flou est visible et ne gêne pas la lecture

## 9. Synthèse vocale (Module 8)

- [ ] Le mode "Écouter" lit le texte à voix haute
- [ ] Le surlignage est synchronisé avec la voix
- [ ] Les contrôles Pause/Reprendre/Stop fonctionnent
- [ ] Le réglage de vitesse (0.5x-3x) fonctionne
- [ ] Le réglage du volume fonctionne
- [ ] Le choix de la voix fonctionne (si plusieurs voix FR disponibles)

## 10. Mode mixte lecture+écoute (Module 8 bis)

- [ ] Le mode "Lire + Écouter" active la voix ET le surlignage visuel
- [ ] L'utilisateur peut lire le texte pendant que la voix parle

## 11. Mode "Je lis" (Module 9)

- [ ] Le microphone est demandé à l'activation
- [ ] Les mots prononcés sont reconnus et surlignés en vert
- [ ] Les erreurs sont affichées en rouge
- [ ] Les mots omis passent en orange après un délai
- [ ] Les statistiques (vitesse orale, précision) s'affichent en temps réel
- [ ] Le bilan de fin affiche une note (Excellent/Bien/Peut mieux faire)
- [ ] Sur Firefox : message "navigateur non compatible" affiché clairement
- [ ] Pause/Reprise du micro fonctionne

## 12. Test de vitesse (Module 10)

- [ ] La page de test propose un texte calibré
- [ ] Le chronomètre démarre à la première interaction
- [ ] Le QCM s'affiche après la lecture
- [ ] La vitesse effective (MPM x compréhension) est calculée
- [ ] Le niveau (Débutant/Intermédiaire/Avancé/Expert) est attribué
- [ ] Le résultat est sauvegardé dans l'historique

## 13. Tables de Schulte (Module 13)

- [ ] Les grilles 3x3 à 7x7 s'affichent correctement
- [ ] Le chronomètre fonctionne
- [ ] Les erreurs sont comptabilisées
- [ ] Les records sont sauvegardés et affichés

## 14. Exercices visuels (Module 14)

- [ ] Exercice Flash : mots affichés brièvement, réponse attendue
- [ ] Exercice Vision périphérique : mots latéraux détectables
- [ ] Exercice Détection rapide : cible à repérer dans une grille
- [ ] Exercice Anti-régression : texte défilant, questions
- [ ] Les niveaux augmentent en difficulté
- [ ] Les scores sont sauvegardés

## 15. Méthodes d'étude (Module 15)

- [ ] L'assistant SQ3R guide à travers les 5 étapes
- [ ] L'assistant PQ4R guide à travers les 6 étapes
- [ ] Les notes prises à chaque étape sont sauvegardées
- [ ] Les sessions d'étude sont listées dans le panneau

## 16. Résumé automatique (Module 16)

- [ ] Le résumé court/moyen/détaillé est généré
- [ ] Les mots-clés sont extraits
- [ ] Les définitions sont affichées
- [ ] Le résumé est cohérent (pas de phrases coupées)

## 17. Flashcards (Module 17)

- [ ] Les flashcards sont générées automatiquement
- [ ] Le mode révision fonctionne (cliquer pour révéler)
- [ ] L'algorithme SM-2 ajuste les intervalles de révision
- [ ] L'export JSON/CSV fonctionne
- [ ] Le compteur "cartes à réviser aujourd'hui" est correct

## 18. Statistiques (Module 18)

- [ ] Le dashboard affiche les statistiques globales
- [ ] Les graphiques (courbes, barres) se chargent
- [ ] Le streak quotidien est correct
- [ ] Le nombre de livres terminés est correct
- [ ] La vitesse moyenne et la meilleure vitesse sont correctes

## 19. Gamification (Module 19)

- [ ] Le profil affiche le niveau et l'XP
- [ ] Les badges débloqués sont visibles
- [ ] Un toast de notification apparaît au déblocage d'un badge
- [ ] La barre de progression vers le niveau suivant est correcte

## 20. Accessibilité (Module 20)

- [ ] La police OpenDyslexic s'active/désactive correctement
- [ ] L'espacement des lettres et des mots est réglable
- [ ] Le mode fort contraste est lisible
- [ ] L'échelle de police agrandit tout le texte
- [ ] La règle de lecture masque les lignes hors focus
- [ ] La navigation au clavier fonctionne (Tab, Entrée, Échap)

## 21. Programme adaptatif (Module 21)

- [ ] Le programme de 6 semaines se crée après un test de vitesse
- [ ] La séance du jour propose les bonnes activités
- [ ] Les activités se marquent comme terminées
- [ ] Le programme s'adapte aux résultats (ajustement des cibles)

## 22. IA facultative (Module 22)

- [ ] Sans clé API : le fournisseur local génère des QCM et résumés
- [ ] La saisie de clé Gemini fonctionne (champ masqué)
- [ ] Le bouton "Tester la clé" valide une clé correcte
- [ ] Le bouton "Tester la clé" refuse une clé invalide
- [ ] Le cache IA évite les appels en double
- [ ] Le bouton "Vider le cache" fonctionne
- [ ] L'avertissement de confidentialité s'affiche avant le premier envoi
- [ ] Le panneau IA dans le SidePanel affiche les 3 onglets (QCM, Résumé, Flashcards)

## 23. PWA et données (Module 23)

- [ ] L'application fonctionne hors ligne après le premier chargement
- [ ] L'export JSON télécharge un fichier avec toutes les données
- [ ] L'import JSON restaure les données correctement
- [ ] L'import avec fusion (sans écraser) fonctionne
- [ ] La position de lecture est sauvegardée et restaurée ("Reprendre ?")

## 24. Thèmes et UI

- [ ] Le thème clair s'affiche correctement
- [ ] Le thème sombre s'affiche correctement
- [ ] Le thème "Système" suit la préférence OS
- [ ] Le layout 3 colonnes fonctionne en desktop
- [ ] Les panneaux se masquent/affichent
- [ ] Sur mobile : le Drawer s'ouvre/ferme correctement

## 25. Onboarding (Module 0)

- [ ] Au premier lancement, l'écran d'onboarding s'affiche
- [ ] Le choix du mode d'apprentissage est mémorisé
- [ ] Le sélecteur de mode apparaît à l'ouverture d'un document
- [ ] Le mode "auto" recommande un mode adapté au profil

## 26. Performance

- [ ] Import d'un PDF de 200+ pages : pas de gel supérieur à 5 secondes
- [ ] Lecture RSVP à 800 MPM : pas de lag visible
- [ ] Le dashboard avec 100+ sessions : graphiques fluides
- [ ] La taille du build de production est raisonnable (<2 Mo gzip)

## 27. Navigateurs

- [ ] Chrome desktop (dernière version) : tous les modules fonctionnent
- [ ] Chrome mobile (Android) : responsive, pas de débordement
- [ ] Safari mobile (iOS) : responsive, synthèse vocale fonctionne
- [ ] Firefox desktop : tous les modules sauf lecture à voix haute (message affiché)
- [ ] Edge desktop : tous les modules fonctionnent

---

## Résumé

| Catégorie | Nombre de tests |
|-----------|----------------|
| Installation | 7 |
| Import | 8 |
| Bibliothèque | 5 |
| Lecture | 32 |
| Entraînement | 15 |
| Étude/Mémorisation | 15 |
| Stats/Gamification | 10 |
| Accessibilité | 7 |
| IA | 8 |
| PWA/Données | 5 |
| UI/Thèmes | 7 |
| Performance | 4 |
| Navigateurs | 5 |
| **Total** | **128** |
