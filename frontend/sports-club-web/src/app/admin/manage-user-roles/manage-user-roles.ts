import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminUserRolesService, ManagedUserRole, RoleChangeAudit } from '../../services/admin-user-roles.service';

@Component({
  selector: 'app-manage-user-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-user-roles.html',
  styleUrl: './manage-user-roles.scss'
})
export class ManageUserRoles {
  private readonly rolesService = inject(AdminUserRolesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);

  users: ManagedUserRole[] = [];
  audit: RoleChangeAudit[] = [];
  search = '';
  page = 1;
  totalCount = 0;
  pageSize = 25;
  loading = false;
  changingUserId: string | null = null;
  error = '';
  success = '';

  constructor() {
    this.search = this.route.snapshot.queryParamMap.get('search') ?? '';
    this.load();
    this.loadAudit();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.rolesService.list(this.search.trim(), this.page).subscribe({
      next: result => { this.users = result.items; this.totalCount = result.totalCount; this.pageSize = result.pageSize; this.loading = false; this.cdr.markForCheck(); },
      error: error => { this.error = error instanceof HttpErrorResponse && error.status === 403 ? 'Your account does not have Admin access.' : 'Users could not be loaded.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  updateRole(user: ManagedUserRole): void {
    if (!user.userId || user.role === 'Unlinked') {
      this.error = 'This member has no linked Identity login. A verified account-linking workflow is required before roles can be changed.';
      return;
    }
    const nextRole = user.role === 'Admin' ? 'Member' : 'Admin';
    const action = nextRole === 'Admin' ? 'Grant Admin access to' : 'Revoke Admin access from';
    if (!confirm(`${action} ${user.name} (${user.email})? Their sessions will be revoked and they must sign in again.`)) return;

    this.changingUserId = user.userId;
    this.error = '';
    this.success = '';
    this.rolesService.setRole(user.userId, nextRole).subscribe({
      next: result => {
        this.success = result.message;
        this.changingUserId = null;
        this.load();
        this.loadAudit();
      },
      error: error => {
        const body = error instanceof HttpErrorResponse ? error.error as { message?: string } | null : null;
        this.error = body?.message ?? 'The role could not be changed. Refresh and try again.';
        this.changingUserId = null;
        this.cdr.markForCheck();
      }
    });
  }

  loadAudit(): void {
    this.rolesService.getAudit().subscribe({
      next: records => { this.audit = records; this.cdr.markForCheck(); },
      error: () => { this.audit = []; this.cdr.markForCheck(); }
    });
  }

  previousPage(): void { if (this.page > 1) { this.page--; this.load(); } }
  nextPage(): void { if (this.page * this.pageSize < this.totalCount) { this.page++; this.load(); } }
}
