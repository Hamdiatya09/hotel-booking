# Hotel Booking – front-end Angular

Interface Angular 22 du projet Hotel Booking (DS1 Spring Boot). Elle appelle l'API REST Spring Boot (`/api/...`).

## Lancer le projet

1. Démarrer MySQL dans XAMPP.
2. Lancer le back-end Spring Boot (port **8080** par défaut, sinon le port mis dans `proxy.conf.json`).
3. Double-cliquer sur `lancer.bat` (ou `npm install` puis `ng serve`).
4. Ouvrir http://localhost:4200/

`proxy.conf.json` envoie les appels `/api/...` vers le back-end : pas besoin de CORS.
Si le back-end tourne sur un autre port (ex. 8081), changer `target` dans `proxy.conf.json`.

## Structure

```
src/app/
  app.ts / app.html        menu + <router-outlet />
  app.routes.ts            la connexion entre les pages (routes)
  components/
    dashboard/             tableau de bord
    reserver/              recherche des chambres libres + fenêtre de réservation
    reservations/          liste, encaisser, arrivée / départ, annuler
    hotels/                hôtels, chambres et types de chambre (CRUD)
    clients/               clients (CRUD)
    extras/                services en plus (CRUD)
    modal/                 fenêtre modale réutilisable (@Input / @Output)
  services/
    crud.service.ts        service CRUD générique (getAll, getById, create, update, delete)
    hotel.service.ts …     un service par entité, avec ses requêtes en plus
    store.service.ts       les données en signals (forkJoin)
    toast.service.ts       notifications + traduction des erreurs de l'API
    helpers.ts             dates, montants, photos
  pipes/
    money-pipe.ts          {{ 140 | money }} -> 140,00 DT
    status-pipe.ts         {{ 'CONFIRMED' | statut }} -> Confirmée
```

## Tests

```
ng test
```
