# DESIGN.md — Portail COM SEN'EAU, Médiathèque

## Principes
Interface interne, sobre et lisible. Textes en français. La liste sert à choisir, le panneau d'aperçu à vérifier puis agir.

## Couleurs
| Rôle | Valeur |
|---|---|
| Primaire (actions, liens, sélection) | `#00508F` |
| Primaire au survol | `#003A69` |
| Accent SEN'EAU | `#5DA423` |
| Fond de page | `#F3F6FA` |
| Surface (cartes, en-tête) | `#FFFFFF` |
| Fond d'aperçu | `#E9EEF5` |
| Bordure de carte | `#DFE5EE` |
| Bordure de champ et bouton | `#C5CFDD` |
| Texte | `#152033` |
| Texte secondaire | `#566377` |
| Sélection (fond) | `#E6F0FA` |
| Succès (fond / texte) | `#EDF7E6` / `#34660F` |
| Badge PDF (fond / texte) | `#FDEAEA` / `#A61B1B` |
| Badge IMG (fond / texte) | `#E9F5DF` / `#34660F` |
| Filtre actif (fond / texte) | `#152033` / `#FFFFFF` |

## Typographie
- Titres : Poppins 600 (page 24px, document 20px, application 16px)
- Texte : Lato 400 et 700, 14px ; secondaire 12 à 13px

## Formes et espacements
- Rayons : cartes 14px ; champs, boutons et lignes 10px ; badges 8px ; filtres en pastille
- Hauteur des champs et boutons : 44px (48px pour les actions mobiles)
- Espacements : 4, 8, 12, 16, 20, 24, 32px
- Ombre réservée à la page du document : `0 6px 20px rgba(21,32,51,0.12)`

## Composants
- **En-tête** : logo « SE » 40px (liseré vert), titre et sous-titre, navigation, pastille « MinIO connecté »
- **Recherche** : champ pleine largeur
- **Filtres** : Tous, Communiqués, Brèves, Notes
- **Ligne de fichier** : badge de type, nom sur une ligne (tronqué), module · taille · date
- **Bouton principal** : fond primaire, texte blanc (« Télécharger »)
- **Bouton secondaire** : fond blanc, bordure, texte primaire (« Utiliser ce fichier »)
- **Métadonnées** : format, taille, date d'ajout, module, ID

## Mise en page
- Desktop (1280px) : contenu limité à 1440px ; liste d'environ 390px, aperçu flexible ; écart 20px
- Mobile (390px) : deux écrans, liste puis aperçu ; actions en bas d'écran

## États
| État | Comportement |
|---|---|
| Aucun fichier sélectionné | Icône et invitation à choisir un fichier |
| Chargement | Blocs gris, message « Chargement de l'aperçu… » |
| Recherche sans résultat | Message et bouton « Effacer la recherche » |
| Aperçu indisponible | Message, « Réessayer », métadonnées conservées |

## Accessibilité
Éléments natifs (`button`, `a`, `input`), libellés explicites, cibles d'au moins 44px.

## Écrans
Chaque dossier contient `code.html` (statique) et `screen.png` (image en 2x).
