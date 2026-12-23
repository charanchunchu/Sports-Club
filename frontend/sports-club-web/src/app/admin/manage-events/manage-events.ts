import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_BASE_URL } from '../../services/api.config';

interface Sport { id: number; name: string; }
interface ClubEvent { id: number; title: string; sportId: number; sport: string; date: string; time: string; location: string; description: string; status: 'Upcoming' | 'Completed' | 'Cancelled' | string; }

@Component({
  selector: 'app-manage-events', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './manage-events.html'
})
export class ManageEvents implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly eventsApiUrl = `${API_BASE_URL}/events`;
  private readonly sportsApiUrl = `${API_BASE_URL}/sports`;
  sports: Sport[] = [];
  events: ClubEvent[] = [];
  eventTitle = '';
  selectedSport: number | null = null;
  eventDate = '';
  eventTime = '';
  eventLocation = '';
  eventDescription = '';
  eventStatus: 'Upcoming' | 'Completed' | 'Cancelled' = 'Upcoming';
  editingId: number | null = null;
  isLoading = false;
  isSaving = false;
  deletingId: number | null = null;
  errorMessage = '';
  successMessage = '';
  searchText = '';
  statusFilter = 'All';

  ngOnInit(): void { this.loadSports(); this.loadEvents(); }

  get filteredEvents(): ClubEvent[] {
    const term = this.searchText.trim().toLowerCase();
    return this.events.filter(event => {
      const matchesText = !term || [event.title, event.sport, event.location].some(value => value.toLowerCase().includes(term));
      return matchesText && (this.statusFilter === 'All' || event.status === this.statusFilter);
    });
  }

  loadSports(): void {
    this.http.get<Sport[]>(this.sportsApiUrl).subscribe({
      next: rows => { this.sports = rows; this.cdr.markForCheck(); },
      error: error => { this.errorMessage = this.message(error, 'Sports could not be loaded for the event form.'); this.cdr.markForCheck(); }
    });
  }

  loadEvents(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.http.get<ClubEvent[]>(this.eventsApiUrl).subscribe({
      next: rows => { this.events = rows; this.isLoading = false; this.cdr.markForCheck(); },
      error: error => { this.errorMessage = this.message(error, 'Events could not be loaded.'); this.isLoading = false; this.cdr.markForCheck(); }
    });
  }

  saveEvent(): void {
    if (this.isSaving) return;
    if (!this.eventTitle.trim() || this.selectedSport === null || !this.eventDate || !this.eventTime || !this.eventLocation.trim() || !this.eventDescription.trim()) {
      this.errorMessage = 'Complete all required event fields before saving.';
      return;
    }
    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';
    const body = { title: this.eventTitle.trim(), sportId: this.selectedSport, eventDate: this.eventDate, eventTime: this.eventTime.length === 5 ? `${this.eventTime}:00` : this.eventTime, location: this.eventLocation.trim(), description: this.eventDescription.trim(), status: this.eventStatus };
    const request = this.editingId === null ? this.http.post(this.eventsApiUrl, body) : this.http.put(`${this.eventsApiUrl}/${this.editingId}`, body);
    request.subscribe({
      next: () => { this.isSaving = false; this.successMessage = this.editingId === null ? 'Event created.' : 'Event updated.'; this.resetForm(); this.loadEvents(); },
      error: error => { this.isSaving = false; this.errorMessage = this.message(error, 'Event could not be saved.'); this.cdr.markForCheck(); }
    });
  }

  editEvent(event: ClubEvent): void {
    this.editingId = event.id; this.eventTitle = event.title; this.selectedSport = event.sportId;
    this.eventDate = event.date; this.eventTime = event.time; this.eventLocation = event.location;
    this.eventDescription = event.description; this.eventStatus = event.status as 'Upcoming' | 'Completed' | 'Cancelled';
    this.errorMessage = ''; this.successMessage = '';
  }

  deleteEvent(event: ClubEvent): void {
    if (this.deletingId !== null || !confirm(`Delete “${event.title}”? Events with registrations must be cancelled instead.`)) return;
    this.deletingId = event.id;
    this.errorMessage = '';
    this.http.delete<void>(`${this.eventsApiUrl}/${event.id}`).subscribe({
      next: () => { this.deletingId = null; this.successMessage = 'Event deleted.'; if (this.editingId === event.id) this.resetForm(); this.loadEvents(); },
      error: error => { this.deletingId = null; this.errorMessage = this.message(error, 'Event could not be deleted. Cancel the event to preserve its registration history.'); this.cdr.markForCheck(); }
    });
  }

  resetForm(): void { this.eventTitle = ''; this.selectedSport = null; this.eventDate = ''; this.eventTime = ''; this.eventLocation = ''; this.eventDescription = ''; this.eventStatus = 'Upcoming'; this.editingId = null; }
  private message(error: unknown, fallback: string): string { return error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : fallback; }
}
