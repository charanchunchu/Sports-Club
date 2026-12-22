import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_BASE_URL } from '../../services/api.config';

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  mobile: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAtUtc: string;
}

@Component({
  selector: 'app-manage-contact-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-contact-messages.html',
  styleUrl: './manage-contact-messages.scss'
})
export class ManageContactMessages {
  @Output() backToDashboard = new EventEmitter<void>();
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  messages: ContactMessage[] = [];
  search = '';
  loading = false;
  error = '';
  selected: ContactMessage | null = null;

  constructor() { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.http.get<ContactMessage[]>(`${API_BASE_URL}/contact`, { params: this.search ? { search: this.search } : {} }).subscribe({
      next: messages => { this.messages = messages; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'Messages could not be loaded.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  open(message: ContactMessage): void {
    this.selected = message;
    if (!message.isRead) this.http.put<void>(`${API_BASE_URL}/contact/${message.id}/read`, {}).subscribe({
      next: () => { message.isRead = true; this.cdr.markForCheck(); },
      error: () => { this.error = 'The message could not be marked as read.'; this.cdr.markForCheck(); }
    });
  }

  delete(message: ContactMessage): void {
    if (!confirm(`Delete the message from ${message.name}?`)) return;
    this.http.delete<void>(`${API_BASE_URL}/contact/${message.id}`).subscribe({
      next: () => { this.messages = this.messages.filter(item => item.id !== message.id); if (this.selected?.id === message.id) this.selected = null; this.cdr.markForCheck(); },
      error: () => { this.error = 'The message could not be deleted.'; this.cdr.markForCheck(); }
    });
  }
}
