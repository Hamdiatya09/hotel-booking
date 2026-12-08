import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

// Fenêtre modale réutilisable : le contenu est placé entre <app-modal> et </app-modal>
@Component({
  selector: 'app-modal',
  imports: [],
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})
export class Modal {
  title = input.required<string>();
  subtitle = input('');
  photo = input<string | null>(null);
  closed = output<void>(); // Émis vers le parent quand la fenêtre se ferme

  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    // La fenêtre s'ouvre dès que le parent l'affiche (avec @if)
    afterNextRender(() => this.dlg().nativeElement.showModal());
  }

  close() {
    this.dlg().nativeElement.close();
  }
}
