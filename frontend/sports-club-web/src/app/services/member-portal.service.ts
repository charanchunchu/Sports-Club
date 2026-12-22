import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.config';
import { ClubEvent, Member, Registration } from '../models/club.models';

@Injectable({ providedIn: 'root' })
export class MemberPortalService {
  private readonly http = inject(HttpClient);
  getProfile(): Observable<Member> { return this.http.get<Member>(`${API_BASE_URL}/members/me`); }
  updateProfile(request: { name: string; mobile: string }): Observable<void> {
    return this.http.put<void>(`${API_BASE_URL}/members/me`, request);
  }
  getRegistrations(): Observable<Registration[]> { return this.http.get<Registration[]>(`${API_BASE_URL}/registrations/me`); }
  registerForEvent(eventId: number): Observable<{ id: number; message: string }> {
    return this.http.post<{ id: number; message: string }>(`${API_BASE_URL}/registrations/me`, { eventId });
  }
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${API_BASE_URL}/auth/change-password`, { currentPassword, newPassword });
  }
  getEvents(): Observable<ClubEvent[]> { return this.http.get<ClubEvent[]>(`${API_BASE_URL}/events`); }
}
