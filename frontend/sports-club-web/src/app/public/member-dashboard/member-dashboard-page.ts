import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClubEvent } from '../../models/club.models';
import { EventsService } from '../../services/events.service';
import { MemberPortalService } from '../../services/member-portal.service';
import { Member, Registration } from '../../models/club.models';

@Component({
  selector: 'app-member-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './member-dashboard-page.html',
  styleUrl: './member-dashboard-page.scss'
})
export class MemberDashboardPage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly eventsService = inject(EventsService);
  private readonly portal = inject(MemberPortalService);
  events: ClubEvent[] = [];
  member: Member | null = null;
  registrations: Registration[] = [];
  registeringEventId: number | null = null;
  notice = '';
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    this.eventsService.getAll().subscribe({
      next: (events) => { this.events = events.filter((event) => event.status === 'Upcoming'); this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'Upcoming events could not be loaded.'; this.loading = false; this.cdr.markForCheck(); }
    });
    this.portal.getProfile().subscribe({
      next: (member) => { this.member = member; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'Your member profile could not be loaded.'; this.cdr.markForCheck(); }
    });
    this.portal.getRegistrations().subscribe({
      next: (registrations) => { this.registrations = registrations; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'Your registrations could not be loaded.'; this.cdr.markForCheck(); }
    });
  }

  isRegistered(eventId: number): boolean {
    return this.registrations.some(registration => registration.eventId === eventId && registration.type === 'Event');
  }

  register(eventId: number): void {
    if (this.registeringEventId !== null || this.isRegistered(eventId)) return;
    this.registeringEventId = eventId;
    this.notice = '';
    this.portal.registerForEvent(eventId).subscribe({
      next: () => {
        this.registeringEventId = null;
        this.notice = 'You are registered for this event.';
        this.portal.getRegistrations().subscribe({ next: rows => { this.registrations = rows; this.cdr.markForCheck(); } });
        this.cdr.markForCheck();
      },
      error: () => { this.registeringEventId = null; this.notice = 'Event registration failed. Check whether this event is still open.'; this.cdr.markForCheck(); }
    });
  }

  localDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 12);
  }
}
