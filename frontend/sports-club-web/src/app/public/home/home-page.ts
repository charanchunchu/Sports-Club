import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ClubEvent, GalleryItem, Sport } from '../../models/club.models';
import { EventsService } from '../../services/events.service';
import { GalleryService } from '../../services/gallery.service';
import { SportsService } from '../../services/sports.service';
import { sportPhoto } from '../public-image';
import { SiteContent, SiteContentService } from '../../services/site-content.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss'
})
export class HomePage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly sportsService = inject(SportsService);
  private readonly eventsService = inject(EventsService);
  private readonly galleryService = inject(GalleryService);
  private readonly contentService = inject(SiteContentService);

  sports: Sport[] = [];
  events: ClubEvent[] = [];
  gallery: GalleryItem[] = [];
  siteContent: SiteContent = {};
  loading = false;
  hasError = false;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    forkJoin({
      sports: this.sportsService.getAll().pipe(catchError(() => { this.hasError = true; return of([]); })),
      events: this.eventsService.getAll().pipe(catchError(() => { this.hasError = true; return of([]); })),
      gallery: this.galleryService.getAll().pipe(catchError(() => { this.hasError = true; return of([]); }))
    }).subscribe({
      next: (data) => {
        this.sports = data.sports.slice(0, 3);
        this.events = data.events.filter((event) => event.status === 'Upcoming').slice(0, 3);
        this.gallery = data.gallery.slice(0, 3);
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
    this.contentService.getPublic().subscribe({
      next: content => { this.siteContent = content; this.cdr.markForCheck(); }
    });
  }

  photoForSport(name: string): string {
    return sportPhoto(name);
  }

  localDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 12);
  }
}
