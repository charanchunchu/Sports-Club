import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../services/api.config';

interface Sport { id: number; name: string; icon: string; description: string; isActive: boolean; createdAtUtc: string; }

@Component({
  selector: 'app-manage-sports', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './manage-sports.html'
})
export class ManageSports implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly apiUrl = `${API_BASE_URL}/sports`;
  sports: Sport[] = [];
  sportName = '';
  sportIcon = '';
  sportDescription = '';
  sportIsActive = true;
  searchText = '';
  editingId: number | null = null;
  errorMessage = '';
  successMessage = '';
  isLoading = false;
  isSaving = false;
  deletingId: number | null = null;

  ngOnInit(): void { this.loadSports(); }

  get filteredSports(): Sport[] {
    const term = this.searchText.trim().toLowerCase();
    return this.sports.filter(sport => !term || sport.name.toLowerCase().includes(term) || sport.description.toLowerCase().includes(term));
  }

  loadSports(): void {
    this.isLoading = true;
    this.http.get<Sport[]>(this.apiUrl).subscribe({
      next: rows => { this.sports = rows; this.isLoading = false; this.cdr.markForCheck(); },
      error: error => { this.errorMessage = this.message(error, 'Sports could not be loaded.'); this.isLoading = false; this.cdr.markForCheck(); }
    });
  }

  saveSport(): void {
    if (this.isSaving) return;
    if (!this.sportName.trim() || !this.sportDescription.trim()) {
      this.errorMessage = 'Sport name and description are required.';
      return;
    }
    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';
    const body = { name: this.sportName.trim(), description: this.sportDescription.trim(), icon: this.sportIcon.trim(), isActive: this.sportIsActive };
    const request: Observable<unknown> = this.editingId === null
      ? this.http.post<Sport>(this.apiUrl, body)
      : this.http.put<void>(`${this.apiUrl}/${this.editingId}`, body);
    request.subscribe({
      next: () => { this.isSaving = false; this.successMessage = this.editingId === null ? 'Sport added.' : 'Sport updated.'; this.resetForm(); this.loadSports(); },
      error: error => { this.isSaving = false; this.errorMessage = this.message(error, 'Sport could not be saved.'); this.cdr.markForCheck(); }
    });
  }

  editSport(sport: Sport): void {
    this.editingId = sport.id;
    this.sportName = sport.name;
    this.sportIcon = sport.icon;
    this.sportDescription = sport.description;
    this.sportIsActive = sport.isActive;
    this.errorMessage = '';
    this.successMessage = '';
  }

  toggleActive(sport: Sport): void {
    if (this.isSaving) return;
    this.isSaving = true;
    this.errorMessage = '';
    this.http.put<void>(`${this.apiUrl}/${sport.id}`, { name: sport.name, description: sport.description, icon: sport.icon, isActive: !sport.isActive }).subscribe({
      next: () => { this.isSaving = false; this.successMessage = `${sport.name} ${sport.isActive ? 'deactivated' : 'activated'}.`; this.loadSports(); },
      error: error => { this.isSaving = false; this.errorMessage = this.message(error, 'Sport status could not be updated.'); this.cdr.markForCheck(); }
    });
  }

  deleteSport(sport: Sport): void {
    if (this.deletingId !== null || !confirm(`Delete ${sport.name}? This is only allowed when no members or events reference it.`)) return;
    this.deletingId = sport.id;
    this.errorMessage = '';
    this.http.delete<void>(`${this.apiUrl}/${sport.id}`).subscribe({
      next: () => { this.deletingId = null; this.successMessage = `${sport.name} deleted.`; if (this.editingId === sport.id) this.resetForm(); this.loadSports(); },
      error: error => { this.deletingId = null; this.errorMessage = this.message(error, 'The sport could not be deleted. Deactivate it if it is in use.'); this.cdr.markForCheck(); }
    });
  }

  resetForm(): void { this.sportName = ''; this.sportIcon = ''; this.sportDescription = ''; this.sportIsActive = true; this.editingId = null; }
  private message(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : fallback;
  }
}
