import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.config';

export type SiteContentKey = 'ClubName' | 'ClubDescription' | 'ClubAddress' | 'ClubPhone' | 'ClubEmail' | 'ClubHours' | 'HomeHeroTitle' | 'HomeHeroDescription' | 'AboutDescription' | 'FooterText';
export type SiteContent = Partial<Record<SiteContentKey, string>>;

@Injectable({ providedIn: 'root' })
export class SiteContentService {
  private readonly http = inject(HttpClient);
  getPublic(): Observable<SiteContent> { return this.http.get<SiteContent>(`${API_BASE_URL}/site-content`); }
  update(key: SiteContentKey, value: string): Observable<{ key: string; value: string; updatedAtUtc: string }> {
    return this.http.put<{ key: string; value: string; updatedAtUtc: string }>(`${API_BASE_URL}/site-content/${encodeURIComponent(key)}`, { value });
  }
}
