import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ClubEvent } from '../models/club.models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class EventsService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<ClubEvent[]> {
    return this.http.get<ClubEvent[]>(`${API_BASE_URL}/events`);
  }
}
