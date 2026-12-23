import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardService, DashboardStatistics, RecentRegistration } from '../../services/admin-dashboard.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss'
})
export class AdminDashboard implements OnInit {
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly auth = inject(AuthService);

  stats: { title: string; value: string; icon: string }[] = [];
  recentRegistrations: RecentRegistration[] = [];
  isLoading = true;
  loadError = '';

  ngOnInit(): void {
    this.dashboardService.getStatistics().subscribe({
      next: (data) => { this.setStats(data); this.isLoading = false; this.cdr.markForCheck(); },
      error: () => { this.loadError = 'Dashboard statistics could not be loaded.'; this.isLoading = false; this.cdr.markForCheck(); }
    });
    this.dashboardService.getRecentRegistrations().subscribe({
      next: (rows) => { this.recentRegistrations = rows; this.cdr.markForCheck(); },
      error: () => { this.loadError = 'Recent registrations could not be loaded.'; this.cdr.markForCheck(); }
    });
  }

  private setStats(data: DashboardStatistics): void {
    this.stats = [
      { title: 'Total Members', value: String(data.totalMembers), icon: '👥' },
      { title: 'Active Members', value: String(data.activeMembers), icon: '✓' },
      { title: 'Sports', value: String(data.totalSports), icon: '⚽' },
      { title: 'Upcoming Events', value: String(data.upcomingEvents), icon: '▦' },
      { title: 'Event registrations', value: String(data.eventRegistrations), icon: '☷' },
      { title: 'Unread messages', value: String(data.unreadContactMessages), icon: '✉' }
    ];
  }
}