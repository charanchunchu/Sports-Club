import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectorRef, Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_BASE_URL } from '../../services/api.config';

interface MonthlyRegistration { year: number; month: number; type: string; count: number; }
interface SportDistribution { sport: string; count: number; }
interface EventParticipation { eventName: string; count: number; }
interface ReportData { from: string; to: string; monthlyRegistrations: MonthlyRegistration[]; sportDistribution: SportDistribution[]; eventParticipation: EventParticipation[]; }

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.scss'
})
export class ReportsPage {
  @Output() backToDashboard = new EventEmitter<void>();
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  from = '';
  to = '';
  report: ReportData | null = null;
  loading = false;
  error = '';

  constructor() { this.load(); }
  load(): void {
    this.loading = true;
    this.error = '';
    let params = new HttpParams();
    if (this.from) params = params.set('from', this.from);
    if (this.to) params = params.set('to', this.to);
    this.http.get<ReportData>(`${API_BASE_URL}/dashboard/reports`, { params }).subscribe({
      next: report => { this.report = report; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'Reports could not be loaded.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }
}
