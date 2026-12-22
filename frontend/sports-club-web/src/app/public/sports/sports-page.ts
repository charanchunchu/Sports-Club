import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sport } from '../../models/club.models';
import { SportsService } from '../../services/sports.service';
import { sportPhoto } from '../public-image';

@Component({
  selector: 'app-sports-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sports-page.html',
  styleUrl: './sports-page.scss'
})
export class SportsPage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly sportsService = inject(SportsService);

  sports: Sport[] = [];
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    this.sportsService.getAll().subscribe({
      next: (sports) => { this.sports = sports; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'We could not load sports right now. Please try again later.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  photoForSport(name: string): string { return sportPhoto(name); }
}
