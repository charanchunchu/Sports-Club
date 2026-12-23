import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-shell.html'
})
export class AdminShell {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  mobileMenuOpen = false;
  sidebarCollapsed = false;

  get currentTitle(): string {
    const segment = this.router.url.split('?')[0].split('/').filter(Boolean).at(-1) ?? 'overview';
    const titles: Record<string, string> = {
      overview: 'Dashboard', sports: 'Sports', events: 'Events', members: 'Members',
      registrations: 'Registrations', gallery: 'Gallery', 'website-content': 'Website content',
      users: 'User & roles', messages: 'Contact messages', reports: 'Reports & analytics'
    };
    return titles[segment] ?? 'Dashboard';
  }

  get currentBreadcrumb(): string {
    const segment = this.router.url.split('?')[0].split('/').filter(Boolean).at(-1) ?? 'overview';
    const groups: Record<string, string> = {
      overview: 'Overview', sports: 'Club / Sports', events: 'Club / Events',
      members: 'People / Members', registrations: 'People / Registrations', gallery: 'Media / Gallery',
      'website-content': 'Website / Content', users: 'Administration / Access',
      messages: 'Inbox', reports: 'Insights'
    };
    return groups[segment] ?? 'Overview';
  }

  closeMobileMenu(): void { this.mobileMenuOpen = false; }

  logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/login'));
  }

  @HostListener('document:keydown.escape')
  onEscape(): void { this.closeMobileMenu(); }
}
