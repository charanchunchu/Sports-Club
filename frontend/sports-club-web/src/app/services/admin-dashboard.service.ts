import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.config';

export interface DashboardStatistics {
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  totalSports: number;
  totalEvents: number;
  upcomingEvents: number;
  totalRegistrations: number;
  membershipRegistrations: number;
  eventRegistrations: number;
  unreadContactMessages: number;
}

export interface RecentRegistration {
  id: number;
  memberId: number;
  memberName: string;
  type: string;
  eventName: string | null;
  registeredAtUtc: string;
}

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private readonly http = inject(HttpClient);
  getStatistics(): Observable<DashboardStatistics> { return this.http.get<DashboardStatistics>(`${API_BASE_URL}/dashboard/statistics`); }
  getRecentRegistrations(): Observable<RecentRegistration[]> { return this.http.get<RecentRegistration[]>(`${API_BASE_URL}/dashboard/recent-registrations`); }
}
