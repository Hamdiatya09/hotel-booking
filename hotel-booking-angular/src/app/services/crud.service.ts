import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';

// Référence simple vers une entité : { id: 1 } (pour les relations envoyées à l'API)
export interface Ref {
  id: number;
}

/**
 * Service CRUD générique : même idée que CrudService / CrudController côté Spring Boot.
 * Chaque service d'entité hérite de cette classe et donne seulement son URL.
 */
export abstract class CrudService<T> {
  protected http = inject(HttpClient);
  protected abstract readonly apiUrl: string;

  getAll(): Observable<T[]> {
    return this.http.get<T[]>(this.apiUrl);
  }

  getById(id: number): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${id}`);
  }

  create(item: T): Observable<T> {
    return this.http.post<T>(this.apiUrl, item);
  }

  update(id: number, item: T): Observable<T> {
    return this.http.put<T>(`${this.apiUrl}/${id}`, item);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
