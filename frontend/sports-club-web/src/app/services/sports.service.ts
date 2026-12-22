import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Sport } from '../models/club.models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class SportsService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Sport[]> {
    return this.http.get<Sport[]>(`${API_BASE_URL}/sports`).pipe(
      map((sports) => sports.filter((sport) => sport.isActive !== false))
    );
  }
}
