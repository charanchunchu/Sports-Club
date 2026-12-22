import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AdminDashboard } from './admin-dashboard/admin-dashboard';
import { ManageEvents } from './manage-events/manage-events';
import { ManageGallery } from './manage-gallery/manage-gallery';
import { ManageMembers } from './manage-members/manage-members';
import { ManageRegistrations } from './manage-registrations/manage-registrations';
import { ManageSports } from './manage-sports/manage-sports';
import { ManageContactMessages } from './manage-contact-messages/manage-contact-messages';
import { ReportsPage } from './reports/reports-page';
import { ManageUserRoles } from './manage-user-roles/manage-user-roles';
import { ManageSiteContent } from './manage-site-content/manage-site-content';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterLink, AdminDashboard, ManageEvents, ManageGallery, ManageMembers, ManageRegistrations, ManageSports, ManageContactMessages, ReportsPage, ManageUserRoles, ManageSiteContent],
  templateUrl: './admin-shell.html'
})
export class AdminShell {
  showAdmin = true;
  showSportsManagement = false;
  showEventsManagement = false;
  showMembersManagement = false;
  showRegistrationsManagement = false;
  showGalleryManagement = false;
  showContactMessages = false;
  showReports = false;
  showUserRoles = false;
  showSiteContent = false;

  constructor(private readonly router: Router) {}
  private readonly auth = inject(AuthService);

  backToWebsite(): void {
    this.router.navigateByUrl('/');
  }

  logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/login'));
  }

  openSportsManagement(): void {
    this.showAdmin = false;
    this.showSportsManagement = true;
  }

  openEventsManagement(): void {
    this.showAdmin = false;
    this.showEventsManagement = true;
  }

  openMembersManagement(): void {
    this.showAdmin = false;
    this.showMembersManagement = true;
  }

  openRegistrationsManagement(): void {
    this.showAdmin = false;
    this.showRegistrationsManagement = true;
  }

  openGalleryManagement(): void {
    this.showAdmin = false;
    this.showGalleryManagement = true;
  }

  openContactMessages(): void {
    this.showAdmin = false;
    this.showContactMessages = true;
  }

  openReports(): void {
    this.showAdmin = false;
    this.showReports = true;
  }

  openUserRoles(): void {
    this.showAdmin = false;
    this.showUserRoles = true;
  }

  openSiteContent(): void {
    this.showAdmin = false;
    this.showSiteContent = true;
  }

  backToDashboard(): void {
    this.showAdmin = true;
    this.showSportsManagement = false;
    this.showEventsManagement = false;
    this.showMembersManagement = false;
    this.showRegistrationsManagement = false;
    this.showGalleryManagement = false;
    this.showContactMessages = false;
    this.showReports = false;
    this.showUserRoles = false;
    this.showSiteContent = false;
  }
}
