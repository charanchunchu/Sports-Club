
import {
  Component,
  EventEmitter,
  Output,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../services/api.config';

interface Sport {
  id: number;
  name: string;
}

interface ClubEvent {
  id: number;
  title: string;
  sportId: number;
  sport: string;
  date: string;
  time: string;
  location: string;
  description: string;
  status: 'Upcoming' | 'Completed';
}

@Component({
  selector: 'app-manage-events',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './manage-events.html',
  styleUrl: './manage-events.scss'
})
export class ManageEvents implements OnInit {

  @Output() backToDashboard = new EventEmitter<void>();

  private eventsApiUrl = `${API_BASE_URL}/events`;
  private sportsApiUrl = `${API_BASE_URL}/sports`;

  sports: Sport[] = [];
  events: ClubEvent[] = [];

  eventTitle = '';
  selectedSport: number | null = null;
  eventDate = '';
  eventTime = '';
  eventLocation = '';
  eventDescription = '';
  eventStatus: 'Upcoming' | 'Completed' = 'Upcoming';

  editingId: number | null = null;

  isLoading = false;
  errorMessage = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadSports();
    this.loadEvents();
  }

  // GET: Load sports for dropdown
  loadSports() {
    this.http.get<Sport[]>(this.sportsApiUrl).subscribe({
      next: (data) => {
        this.sports = data;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading sports:', error);
        this.errorMessage = 'Unable to load sports.';
        this.cdr.detectChanges();
      }
    });
  }

  // GET: Load events
  loadEvents() {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<ClubEvent[]>(this.eventsApiUrl).subscribe({
      next: (data) => {
        this.events = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading events:', error);
        this.errorMessage = 'Unable to load events. Please check the backend.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // POST / PUT: Create or update event
  saveEvent() {
    if (
      !this.eventTitle.trim() ||
      this.selectedSport === null ||
      !this.eventDate ||
      !this.eventTime ||
      !this.eventLocation.trim() ||
      !this.eventDescription.trim()
    ) {
      return;
    }

    const eventData = {
      title: this.eventTitle.trim(),
      sportId: this.selectedSport,
      eventDate: this.eventDate,
      eventTime: this.eventTime + ':00',
      location: this.eventLocation.trim(),
      description: this.eventDescription.trim(),
      status: this.eventStatus
    };

    if (this.editingId !== null) {

      this.http.put(
        `${this.eventsApiUrl}/${this.editingId}`,
        eventData
      ).subscribe({
        next: () => {
          this.resetForm();
          this.loadEvents();
        },
        error: (error) => {
          console.error('Error updating event:', error);
          this.errorMessage = error.error?.message || 'Unable to update event.';
          this.cdr.detectChanges();
        }
      });

    } else {

      this.http.post(this.eventsApiUrl, eventData).subscribe({
        next: () => {
          this.resetForm();
          this.loadEvents();
        },
        error: (error) => {
          console.error('Error creating event:', error);
          this.errorMessage = error.error?.message || 'Unable to create event.';
          this.cdr.detectChanges();
        }
      });

    }
  }

  // Edit event
  editEvent(event: ClubEvent) {
    this.editingId = event.id;
    this.eventTitle = event.title;
    this.selectedSport = event.sportId;
    this.eventDate = event.date;
    this.eventTime = event.time;
    this.eventLocation = event.location;
    this.eventDescription = event.description;
    this.eventStatus = event.status;
  }

  // DELETE: Delete event
  deleteEvent(id: number) {
    const confirmed = confirm('Are you sure you want to delete this event?');

    if (confirmed) {
      this.http.delete(`${this.eventsApiUrl}/${id}`).subscribe({
        next: () => {
          if (this.editingId === id) {
            this.resetForm();
          }

          this.loadEvents();
        },
        error: (error) => {
          console.error('Error deleting event:', error);
          this.errorMessage = 'Unable to delete event.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  resetForm() {
    this.eventTitle = '';
    this.selectedSport = null;
    this.eventDate = '';
    this.eventTime = '';
    this.eventLocation = '';
    this.eventDescription = '';
    this.eventStatus = 'Upcoming';
    this.editingId = null;
  }
}
