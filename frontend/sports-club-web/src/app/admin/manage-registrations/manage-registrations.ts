
import {
  Component,
  EventEmitter,
  Output,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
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
  imports: [FormsModule, DatePipe],
  templateUrl: './manage-registrations.html',
  styleUrl: './manage-registrations.scss'
})
export class ManageRegistrations implements OnInit {

  @Output() backToDashboard = new EventEmitter<void>();

  private apiUrl = `${API_BASE_URL}/registrations`;

  registrations: Registration[] = [];

  selectedType = 'All';
  searchText = '';

  loading = false;
  errorMessage = '';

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
        console.error('Error loading registrations:', error);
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
        registration.mobile.includes(search);

      const matchesType =
        this.selectedType === 'All' ||
        registration.type === this.selectedType;

      return matchesSearch && matchesType;
    });
  }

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
    const confirmed = confirm(
      'Are you sure you want to delete this registration?'
    );

    if (!confirmed) {
      return;
    }

    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this.registrations = this.registrations.filter(
          r => r.id !== id
        );
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error deleting registration:', error);
        alert('Unable to delete registration. Please try again.');
      }
    });
  }
}
