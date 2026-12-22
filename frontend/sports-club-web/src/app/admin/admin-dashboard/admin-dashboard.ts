import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { AdminDashboardService, DashboardStatistics, RecentRegistration } from '../../services/admin-dashboard.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss'
})
export class AdminDashboard implements OnInit {
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly auth = inject(AuthService);

  @Output() backToWebsite = new EventEmitter<void>();
  @Output() manageSports = new EventEmitter<void>();
  @Output() manageEvents = new EventEmitter<void>();
  @Output() manageMembers = new EventEmitter<void>();
  @Output() manageRegistrations = new EventEmitter<void>();
  @Output() manageGallery = new EventEmitter<void>();
  @Output() manageContactMessages = new EventEmitter<void>();
  @Output() viewReports = new EventEmitter<void>();
  @Output() manageUserRoles = new EventEmitter<void>();
  @Output() manageSiteContent = new EventEmitter<void>();

  activeSection = 'Dashboard';
  mobileMenuOpen = false;

  closeMobileMenu(): void { this.mobileMenuOpen = false; }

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
      { title: 'Upcoming Events', value: String(data.upcomingEvents), icon: '📅' },
      { title: 'Registrations', value: String(data.totalRegistrations), icon: '📝' }
    ];
  }

  openSection(section: string) {
    this.activeSection = section;
    this.closeMobileMenu();
  }
}