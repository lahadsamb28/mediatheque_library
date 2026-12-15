# Minio File Picker

Composant standalone Angular 18 pour consulter et sélectionner un fichier existant dans Minio-Service. L’application hôte fournit `HttpClient` et configure l’authentification/intercepteur.

## Configuration

L’URL de base inclut le préfixe API configuré par l’hôte, par exemple `/api/v1/files` :

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideMinioFilePickerConfig } from 'minio-file-picker';

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideMinioFilePickerConfig({
      baseUrl: 'https://minio-service.example/api/v1/files',
      pageSize: 10,
      searchDebounceMs: 250
    })
  ]
});
```

L’URL par défaut est `/api/v1/files`. La bibliothèque ne configure pas l’authentification.

## Sélection dans un module

Importer `MinioFilePickerComponent` dans le composant standalone hôte :

```html
<lib-minio-file-picker
  [(open)]="pickerOpen"
  serviceName="labeau-service"
  applicationLabel="LABEAU"
  moduleName="prelevement"
  (fileSelected)="onFileSelected($event)"
  (cancelled)="pickerOpen = false">
</lib-minio-file-picker>
```

`fileSelected` émet `{ reference, file }`. `file` contient les champs normalisés d’affichage ainsi que la réponse backend originale dans `metadata`. `cancelled` est un événement distinct. Omettre `moduleName` ou lui donner une valeur vide permet de consulter les fichiers de tous les modules de l’application :

```html
<lib-minio-file-picker
  [(open)]="pickerOpen"
  serviceName="labeau-service"
  applicationLabel="LABEAU"
  (fileSelected)="onFileSelected($event)"
  (cancelled)="pickerOpen = false">
</lib-minio-file-picker>
```

## Contrat HTTP

La bibliothèque appelle `GET {baseUrl}/library` avec `serviceName`, `page`, `size`, ainsi que `q` et `moduleName` lorsqu’ils ne sont pas vides. Le contrat backend réel est une page contenant `totalItems`, `totalPages`, `currentPage` et `results`. Chaque élément de `results` contient `resourceId`, `fileName`, `contentType`, `fileSize`, `createdAt`, `module` et `fileUrl`.

Exemple :

```json
{
  "totalItems": 1,
  "totalPages": 1,
  "currentPage": 0,
  "results": [
    {
      "resourceId": 35,
      "fileName": "mise-a-jour-du-reglement-interieur.pdf",
      "contentType": "application/pdf",
      "fileSize": 1859,
      "createdAt": "2026-12-09",
      "module": "communiques",
      "fileUrl": "http://minio-service/api/v1/files/preview/35"
    }
  ]
}
```

La page publique mappe `results` vers `content`, `currentPage` vers `page` et `totalItems` vers `totalElements`. `totalPages` est conservé et `size` reprend la taille demandée. `resourceId` numérique est converti en chaîne; cette même chaîne sert de `reference`. Le `fileUrl` backend n’est pas utilisé pour charger l’aperçu : l’aperçu passe par `GET {baseUrl}/preview/{resourceId}` avec HttpClient et une réponse Blob, afin d’utiliser la base configurée et les intercepteurs hôte. `fileSize` est conservé sans conversion dans le champ public `size`; son unité doit être confirmée côté backend. L’affichage formaté actuel suppose des octets.

## Build

```sh
npx ng build minio-file-picker
```
