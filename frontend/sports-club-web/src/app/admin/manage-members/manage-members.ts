import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../../services/api.config';

interface Member { id: number; name: string; email: string; mobile: string; sportId: number; sport: string; joinDate: string; status: 'Active' | 'Inactive'; }
interface Sport { id: number; name: string; }

@Component({
  selector: 'app-manage-members', standalone: true, imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './manage-members.html'
})
export class ManageMembers implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly membersUrl = `${API_BASE_URL}/members`;
  members: Member[] = [];
  sports: Sport[] = [];
  searchText = '';
  selectedSport = 'All';
  selectedStatus = 'All';
  selectedMember: Member | null = null;
  editForm: { name: string; email: string; mobile: string; sportId: number; status: 'Active' | 'Inactive' } | null = null;
  isLoading = false;
  isSaving = false;
  savingStatusId: number | null = null;
  errorMessage = '';
  successMessage = '';
  page = 1;
  pageSize = 10;

  ngOnInit(): void { this.loadSports(); this.loadMembers(); }

  get filteredMembers(): Member[] {
    const search = this.searchText.trim().toLowerCase();
    return this.members.filter(member => {
      const matchesSearch = !search || member.name.toLowerCase().includes(search) || member.email.toLowerCase().includes(search) || member.mobile.includes(search);
      return matchesSearch && (this.selectedSport === 'All' || member.sport === this.selectedSport) && (this.selectedStatus === 'All' || member.status === this.selectedStatus);
    });
  }
  get pagedMembers(): Member[] { return this.filteredMembers.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get pageCount(): number { return Math.max(1, Math.ceil(this.filteredMembers.length / this.pageSize)); }
  get activeMembers(): number { return this.members.filter(member => member.status === 'Active').length; }
  get inactiveMembers(): number { return this.members.length - this.activeMembers; }

  loadSports(): void {
    this.http.get<Sport[]>(`${API_BASE_URL}/sports`).subscribe({ next: rows => { this.sports = rows; this.cdr.markForCheck(); } });
  }
  loadMembers(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.http.get<Member[]>(this.membersUrl).subscribe({
      next: rows => { this.members = rows; this.isLoading = false; this.page = Math.min(this.page, this.pageCount); this.cdr.markForCheck(); },
      error: error => { this.errorMessage = this.message(error, 'Members could not be loaded.'); this.isLoading = false; this.cdr.markForCheck(); }
    });
  }
  viewMember(member: Member): void { this.selectedMember = member; this.editForm = null; }
  editMember(member: Member): void {
    this.selectedMember = member;
    this.editForm = { name: member.name, email: member.email, mobile: member.mobile, sportId: member.sportId, status: member.status };
    this.errorMessage = '';
  }
  closeDetails(): void { if (this.isSaving) return; this.selectedMember = null; this.editForm = null; }

  saveMember(): void {
    if (!this.selectedMember || !this.editForm || this.isSaving) return;
    if (!this.editForm.name.trim() || !this.editForm.email.trim() || !this.editForm.mobile.trim() || !this.editForm.sportId) {
      this.errorMessage = 'Name, email, mobile and sport are required.';
      return;
    }
    this.isSaving = true;
    this.errorMessage = '';
    const body = { ...this.editForm, name: this.editForm.name.trim(), email: this.editForm.email.trim().toLowerCase(), mobile: this.editForm.mobile.trim() };
    this.http.put<void>(`${this.membersUrl}/${this.selectedMember.id}`, body).subscribe({
      next: () => { this.isSaving = false; this.successMessage = 'Member profile updated.'; this.selectedMember = null; this.editForm = null; this.loadMembers(); },
      error: error => { this.isSaving = false; this.errorMessage = this.message(error, 'Member profile could not be updated.'); this.cdr.markForCheck(); }
    });
  }

  toggleStatus(member: Member): void {
    if (this.savingStatusId !== null) return;
    const nextStatus = member.status === 'Active' ? 'Inactive' : 'Active';
    if (!confirm(`${nextStatus === 'Inactive' ? 'Deactivate' : 'Reactivate'} ${member.name}? Registration history will be retained.`)) return;
    this.savingStatusId = member.id;
    this.http.put<void>(`${this.membersUrl}/${member.id}`, { name: member.name, email: member.email, mobile: member.mobile, sportId: member.sportId, status: nextStatus }).subscribe({
      next: () => { this.savingStatusId = null; this.successMessage = `${member.name} is now ${nextStatus.toLowerCase()}.`; this.loadMembers(); },
      error: error => { this.savingStatusId = null; this.errorMessage = this.message(error, 'Member status could not be updated.'); this.cdr.markForCheck(); }
    });
  }
  previousPage(): void { if (this.page > 1) this.page--; }
  nextPage(): void { if (this.page < this.pageCount) this.page++; }
  private message(error: unknown, fallback: string): string { return error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : fallback; }
}
