import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { StoreService } from './services/store.service';
import { ToastService } from './services/toast.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected store = inject(StoreService);
  protected toasts = inject(ToastService);

  // Le menu : chaque lien mène à une route définie dans app.routes.ts
  protected readonly links = [
    { path: '/dashboard', label: 'Tableau de bord', icon: 'M4 13h6V4H4zm0 7h6v-5H4zm10 0h6v-9h-6zm0-16v5h6V4z' },
    { path: '/reserver', label: 'Réserver', icon: 'M6 21V10a6 6 0 0 1 12 0v11M4 21h16M14 14h.01' },
    { path: '/reservations', label: 'Réservations', icon: 'M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm4 9 2 2 4-4' },
    { path: '/hotels', label: 'Hôtels et chambres', icon: 'M3 21h18M5 21V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v16M9 8h2m2 0h2m-6 4h2m2 0h2m-5 9v-4h4v4' },
    { path: '/clients', label: 'Clients', icon: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8' },
    { path: '/services', label: 'Services', icon: 'M5 12h14M12 5v14M4 4h16v16H4z' },
  ];
}
