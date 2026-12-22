import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.config';

export interface ManagedUserRole {
  id: number;
  userId: string | null;
  name: string;
  email: string;
  status: string;
  role: 'Member' | 'Admin' | 'Unlinked';
}

export interface ManagedUserPage {
  page: number;
  pageSize: number;
  totalCount: number;
  items: ManagedUserRole[];
}

export interface RoleChangeAudit {
  id: number;
  actorUserId: string;
  targetUserId: string;
  previousRole: string;
  newRole: string;
  changedAtUtc: string;
}

@Injectable({ providedIn: 'root' })
export class AdminUserRolesService {
  private readonly http = inject(HttpClient);

  list(search: string, page = 1): Observable<ManagedUserPage> {
    const params = new HttpParams().set('search', search).set('page', page).set('pageSize', 25);
    return this.http.get<ManagedUserPage>(`${API_BASE_URL}/admin/users`, { params });
  }

  setRole(userId: string, role: 'Admin' | 'Member'): Observable<{ message: string; role: string }> {
    return this.http.put<{ message: string; role: string }>(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}/role`, { role });
  }

  getAudit(): Observable<RoleChangeAudit[]> {
    return this.http.get<RoleChangeAudit[]>(`${API_BASE_URL}/admin/users/role-audit`);
  }
}
