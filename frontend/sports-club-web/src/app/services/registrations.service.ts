import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateRegistrationRequest, CreateRegistrationResponse } from '../models/club.models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class RegistrationsService {
  private readonly http = inject(HttpClient);

  create(request: CreateRegistrationRequest): Observable<CreateRegistrationResponse> {
    return this.http.post<CreateRegistrationResponse>(`${API_BASE_URL}/registrations`, request);
  }
}
