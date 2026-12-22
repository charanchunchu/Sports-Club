import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { API_BASE_URL } from './api.config';

export interface AuthUser {
  id: string;
  email: string;
  roles: string[];
  memberId: number | null;
  name: string | null;
}

interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenState = signal<string | null>(null);
  private readonly userState = signal<AuthUser | null>(null);
  readonly user = this.userState.asReadonly();
  readonly signedIn = computed(() => this.userState() !== null);
  readonly isAdmin = computed(() => this.userState()?.roles.includes('Admin') ?? false);

  accessToken(): string | null {
    return this.tokenState();
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/auth/login`, { email, password }, { withCredentials: true })
      .pipe(tap(response => this.accept(response)), map(response => response.user));
  }

  register(details: { name: string; email: string; mobile: string; sportId: number; password: string }): Observable<AuthUser> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/auth/register`, details, { withCredentials: true })
      .pipe(tap(response => this.accept(response)), map(response => response.user));
  }

  refresh(): Observable<boolean> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true }).pipe(
      tap(response => this.accept(response)),
      map(() => true),
      catchError(() => { this.clear(); return of(false); })
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/logout`, {}, { withCredentials: true }).pipe(
      catchError(() => of(void 0)),
      tap(() => this.clear())
    );
  }

  private accept(response: AuthResponse): void {
    this.tokenState.set(response.accessToken);
    this.userState.set(response.user);
  }

  private clear(): void {
    this.tokenState.set(null);
    this.userState.set(null);
  }
}
