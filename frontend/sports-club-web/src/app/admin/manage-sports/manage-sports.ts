import { Component, EventEmitter, Output, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../services/api.config';

interface Sport {
  id: number;
  name: string;
  icon: string;
  description: string;
  isActive: boolean;
  createdAtUtc: string;
}

@Component({
  selector: 'app-manage-sports',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './manage-sports.html',
  styleUrl: './manage-sports.scss'
})
export class ManageSports implements OnInit {

  @Output() backToDashboard = new EventEmitter<void>();

  private apiUrl = `${API_BASE_URL}/sports`;

  sports: Sport[] = [];

  sportName = '';
  sportIcon = '';
  sportDescription = '';

  editingId: number | null = null;
  errorMessage = '';
  isLoading = false;

  constructor(
  private http: HttpClient,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit() {
    this.loadSports();
  }

  // GET: Load sports from backend
  loadSports() {
  this.isLoading = true;
  this.errorMessage = '';

  this.http.get<Sport[]>(this.apiUrl).subscribe({
    next: (data) => {
      this.sports = data;
      this.isLoading = false;

      this.cdr.detectChanges();
    },
    error: (error) => {
      console.error('Error loading sports:', error);
      this.errorMessage = 'Unable to load sports. Please check the backend.';
      this.isLoading = false;

      this.cdr.detectChanges();
    }
  });
}

  // POST / PUT: Add or update sport
  saveSport() {
    if (
      !this.sportName.trim() ||
      !this.sportIcon.trim() ||
      !this.sportDescription.trim()
    ) {
      return;
    }

    const sportData = {
      name: this.sportName.trim(),
      icon: this.sportIcon.trim(),
      description: this.sportDescription.trim()
    };

    if (this.editingId !== null) {
      this.http.put(
        `${this.apiUrl}/${this.editingId}`,
        { ...sportData, isActive: true }
      ).subscribe({
        next: () => {
          this.resetForm();
          this.loadSports();
        },
        error: (error) => {
          console.error('Error updating sport:', error);
          this.errorMessage = error.error?.message || 'Unable to update sport.';
        }
      });
    } else {
      this.http.post<Sport>(this.apiUrl, sportData).subscribe({
        next: () => {
          this.resetForm();
          this.loadSports();
        },
        error: (error) => {
          console.error('Error adding sport:', error);
          this.errorMessage = error.error?.message || 'Unable to add sport.';
        }
      });
    }
  }

  editSport(sport: Sport) {
    this.editingId = sport.id;
    this.sportName = sport.name;
    this.sportIcon = sport.icon;
    this.sportDescription = sport.description;
  }

  // DELETE: Remove sport from backend
  deleteSport(id: number) {
    const confirmed = confirm('Are you sure you want to delete this sport?');

    if (confirmed) {
      this.http.delete(`${this.apiUrl}/${id}`).subscribe({
        next: () => {
          if (this.editingId === id) {
            this.resetForm();
          }

          this.loadSports();
        },
        error: (error) => {
          console.error('Error deleting sport:', error);
          this.errorMessage = 'Unable to delete sport.';
        }
      });
    }
  }

  resetForm() {
    this.sportName = '';
    this.sportIcon = '';
    this.sportDescription = '';
    this.editingId = null;
  }
}
