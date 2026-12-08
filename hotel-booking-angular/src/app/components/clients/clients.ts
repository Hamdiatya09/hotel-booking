import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GuestDto, GuestService } from '../../services/guest.service';
import { fullName, initials, plural } from '../../services/helpers';
import { StoreService } from '../../services/store.service';
import { ToastService, UiError, toUiError } from '../../services/toast.service';
import { Modal } from '../modal/modal';

@Component({
  selector: 'app-clients',
  imports: [FormsModule, Modal],
  templateUrl: './clients.html',
  styleUrl: './clients.css',
})
export class Clients {
  protected store = inject(StoreService);
  private guestService = inject(GuestService);
  private toast = inject(ToastService);

  query = signal('');
  editId = signal<number | null | undefined>(undefined); // undefined = fenêtre fermée, null = nouveau client
  deleting = signal<GuestDto | null>(null);
  form: GuestDto = this.empty();
  formError = signal<UiError | null>(null);

  protected readonly fullName = fullName;
  protected readonly initials = initials;
  protected readonly plural = plural;

  constructor() {
    afterNextRender(() => this.store.reload());
  }

  empty(): GuestDto {
    return { firstName: '', lastName: '', email: '', phone: '' };
  }

  rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.store.guests()
      .filter((g) => !q || `${fullName(g)} ${g.email}`.toLowerCase().includes(q))
      .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  });

  reservationsOf(g: GuestDto) {
    return this.store.reservations().filter((r) => r.guest?.id === g.id && r.status !== 'CANCELLED').length;
  }

  openAdd() {
    this.form = this.empty();
    this.formError.set(null);
    this.editId.set(null);
  }

  openEdit(g: GuestDto) {
    this.form = { ...g };
    this.formError.set(null);
    this.editId.set(g.id!);
  }

  // POST /api/guests ou PUT /api/guests/{id}
  save(modal: Modal) {
    const id = this.editId();
    const request = id ? this.guestService.update(id, this.form) : this.guestService.create(this.form);
    request.subscribe({
      next: (g) => {
        modal.close();
        this.toast.show(id ? 'Client modifié' : 'Client ajouté', fullName(g));
        this.store.reload();
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }

  // DELETE /api/guests/{id}
  confirmDelete(g: GuestDto, modal: Modal) {
    this.guestService.delete(g.id!).subscribe({
      next: () => {
        modal.close();
        this.toast.show('Client supprimé', fullName(g));
        this.store.reload();
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }
}
