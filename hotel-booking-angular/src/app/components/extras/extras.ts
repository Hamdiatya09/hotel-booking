import { Component, afterNextRender, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MoneyPipe } from '../../pipes/money-pipe';
import { ExtraDto, ExtraService } from '../../services/extra.service';
import { extraPhoto } from '../../services/helpers';
import { StoreService } from '../../services/store.service';
import { ToastService, UiError, toUiError } from '../../services/toast.service';
import { Modal } from '../modal/modal';

@Component({
  selector: 'app-extras',
  imports: [FormsModule, MoneyPipe, Modal],
  templateUrl: './extras.html',
  styleUrl: './extras.css',
})
export class Extras {
  protected store = inject(StoreService);
  private extraService = inject(ExtraService);
  private toast = inject(ToastService);

  editId = signal<number | null | undefined>(undefined); // undefined = fenêtre fermée
  deleting = signal<ExtraDto | null>(null);
  form: ExtraDto = { name: '', price: 0 };
  formError = signal<UiError | null>(null);

  protected readonly extraPhoto = extraPhoto;

  constructor() {
    afterNextRender(() => this.store.reload());
  }

  usedIn(x: ExtraDto) {
    return this.store.reservations().filter((r) => r.extras?.some((e) => e.id === x.id)).length;
  }

  openAdd() {
    this.form = { name: '', price: 0 };
    this.formError.set(null);
    this.editId.set(null);
  }

  openEdit(x: ExtraDto) {
    this.form = { ...x };
    this.formError.set(null);
    this.editId.set(x.id!);
  }

  // POST /api/extras ou PUT /api/extras/{id}
  save(modal: Modal) {
    const id = this.editId();
    const request = id ? this.extraService.update(id, this.form) : this.extraService.create(this.form);
    request.subscribe({
      next: (x) => {
        modal.close();
        this.toast.show(id ? 'Service modifié' : 'Service ajouté', x.name);
        this.store.reload();
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }

  // DELETE /api/extras/{id}
  confirmDelete(x: ExtraDto, modal: Modal) {
    this.extraService.delete(x.id!).subscribe({
      next: () => {
        modal.close();
        this.toast.show('Service supprimé', x.name);
        this.store.reload();
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }

  removeImage(event: Event) {
    (event.target as HTMLElement).remove();
  }
}
