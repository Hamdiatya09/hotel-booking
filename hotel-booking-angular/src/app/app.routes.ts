import { Routes } from '@angular/router';
import { Clients } from './components/clients/clients';
import { Dashboard } from './components/dashboard/dashboard';
import { Extras } from './components/extras/extras';
import { Hotels } from './components/hotels/hotels';
import { Reservations } from './components/reservations/reservations';
import { Reserver } from './components/reserver/reserver';

// La connexion entre les pages : chaque adresse affiche un composant dans <router-outlet />
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard, title: 'Tableau de bord – Hotel Booking' },
  { path: 'reserver', component: Reserver, title: 'Réserver – Hotel Booking' },
  { path: 'reservations', component: Reservations, title: 'Réservations – Hotel Booking' },
  { path: 'hotels', component: Hotels, title: 'Hôtels et chambres – Hotel Booking' },
  { path: 'clients', component: Clients, title: 'Clients – Hotel Booking' },
  { path: 'services', component: Extras, title: 'Services – Hotel Booking' },
  { path: '**', redirectTo: 'dashboard' },
];
