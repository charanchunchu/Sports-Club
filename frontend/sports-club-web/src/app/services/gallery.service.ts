import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GalleryItem } from '../models/club.models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class GalleryService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<GalleryItem[]> {
    return this.http.get<GalleryItem[]>(`${API_BASE_URL}/gallery`);
  }
}
