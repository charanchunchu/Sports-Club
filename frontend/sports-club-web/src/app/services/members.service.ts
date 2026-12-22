import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateMemberRequest, CreateMemberResponse, Member } from '../models/club.models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class MembersService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Member[]> {
    return this.http.get<Member[]>(`${API_BASE_URL}/members`);
  }

  create(request: CreateMemberRequest): Observable<CreateMemberResponse> {
    return this.http.post<CreateMemberResponse>(`${API_BASE_URL}/members`, request);
  }
}
