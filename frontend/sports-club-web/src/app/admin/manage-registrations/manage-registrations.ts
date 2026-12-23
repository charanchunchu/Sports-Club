
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../services/api.config';

interface Registration {
  id: number;
  memberId: number;
  name: string;
  email: string;
  mobile: string;
  sport: string;
  type: 'Membership' | 'Event';
  eventId: number | null;
  eventName: string | null;
  registeredAtUtc: string;
}

@Component({
  selector: 'app-manage-registrations',
  standalone: true,
  imports: [FormsModule, DatePipe, RouterLink],
  templateUrl: './manage-registrations.html'
})
export class ManageRegistrations implements OnInit {

  private apiUrl = `${API_BASE_URL}/registrations`;

  registrations: Registration[] = [];

  selectedType = 'All';
  searchText = '';
  fromDate = '';
  toDate = '';
  page = 1;
  pageSize = 20;

  loading = false;
  errorMessage = '';
  successMessage = '';
  deletingId: number | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadRegistrations();
  }

  loadRegistrations(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Registration[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.registrations = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.errorMessage = 'Unable to load registrations. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredRegistrations(): Registration[] {
    const search = this.searchText.trim().toLowerCase();

    return this.registrations.filter(registration => {
      const matchesSearch =
        registration.name.toLowerCase().includes(search) ||
        registration.email.toLowerCase().includes(search) ||
        registration.mobile.includes(search) ||
        (registration.eventName ?? '').toLowerCase().includes(search);

      const matchesType =
        this.selectedType === 'All' ||
        registration.type === this.selectedType;

      const date = registration.registeredAtUtc.slice(0, 10);
      const afterFrom = !this.fromDate || date >= this.fromDate;
      const beforeTo = !this.toDate || date <= this.toDate;

      return matchesSearch && matchesType && afterFrom && beforeTo;
    }).sort((a, b) => b.registeredAtUtc.localeCompare(a.registeredAtUtc));
  }

  get pagedRegistrations(): Registration[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredRegistrations.slice(start, start + this.pageSize);
  }

  get pageCount(): number { return Math.max(1, Math.ceil(this.filteredRegistrations.length / this.pageSize)); }

  get membershipCount(): number {
    return this.registrations.filter(
      r => r.type === 'Membership'
    ).length;
  }

  get eventCount(): number {
    return this.registrations.filter(
      r => r.type === 'Event'
    ).length;
  }

  get registeredMembersCount(): number {
    return new Set(
      this.registrations.map(r => r.memberId)
    ).size;
  }

  deleteRegistration(id: number): void {
    if (this.deletingId !== null) return;
    const confirmed = confirm(
      'Remove this registration record? Membership and event registrations are accepted immediately; this only removes the record.'
    );

    if (!confirmed) {
      return;
    }

    this.deletingId = id;
    this.errorMessage = '';
    this.successMessage = '';
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this.deletingId = null;
        this.registrations = this.registrations.filter(
          r => r.id !== id
        );
        this.successMessage = 'Registration record removed.';
        this.page = Math.min(this.page, this.pageCount);
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.deletingId = null;
        this.errorMessage = error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
          ? error.error.message
          : 'Unable to remove the registration record.';
        this.cdr.markForCheck();
      }
    });
  }

  previousPage(): void { if (this.page > 1) this.page--; }
  nextPage(): void { if (this.page < this.pageCount) this.page++; }
}
