import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ClubEvent } from '../../models/club.models';
import { EventsService } from '../../services/events.service';

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss'
})
export class EventsPage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly eventsService = inject(EventsService);

  events: ClubEvent[] = [];
  loading = false;
  errorMessage = '';
  selectedSport = 'All sports';
  selectedStatus = 'Upcoming';

  get sports(): string[] {
    return ['All sports', ...new Set(this.events.map((event) => event.sport))];
  }

  get filteredEvents(): ClubEvent[] {
    return this.events
      .filter((event) => this.selectedSport === 'All sports' || event.sport === this.selectedSport)
      .filter((event) => this.selectedStatus === 'All statuses' || event.status === this.selectedStatus)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    this.eventsService.getAll().subscribe({
      next: (events) => { this.events = events; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'Events could not be loaded. Please try again later.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  localDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 12);
  }
}
