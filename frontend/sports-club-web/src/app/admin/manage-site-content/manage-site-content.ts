import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteContent, SiteContentKey, SiteContentService } from '../../services/site-content.service';

const fields: { key: SiteContentKey; label: string; multiline?: boolean }[] = [
  { key: 'ClubName', label: 'Club name' },
  { key: 'ClubDescription', label: 'Club description', multiline: true },
  { key: 'ClubAddress', label: 'Club address' },
  { key: 'ClubPhone', label: 'Contact phone' },
  { key: 'ClubEmail', label: 'Contact email' },
  { key: 'ClubHours', label: 'Opening hours' },
  { key: 'HomeHeroTitle', label: 'Home hero headline' },
  { key: 'HomeHeroDescription', label: 'Home hero description', multiline: true },
  { key: 'AboutDescription', label: 'About section', multiline: true },
  { key: 'FooterText', label: 'Footer content', multiline: true }
];

@Component({
  selector: 'app-manage-site-content',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-site-content.html',
  styleUrl: './manage-site-content.scss'
})
export class ManageSiteContent {
  @Output() backToDashboard = new EventEmitter<void>();
  readonly fields = fields;
  values: SiteContent = {};
  loading = false;
  savingKey: SiteContentKey | null = null;
  error = '';
  success = '';
  private readonly contentService = inject(SiteContentService);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() { this.load(); }

  load(): void {
    this.loading = true;
    this.contentService.getPublic().subscribe({
      next: values => { this.values = values; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'Website content could not be loaded.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  save(key: SiteContentKey): void {
    if (this.savingKey) return;
    this.savingKey = key;
    this.error = '';
    this.success = '';
    this.contentService.update(key, this.values[key] ?? '').subscribe({
      next: result => { this.values[key] = result.value; this.success = 'Saved ' + this.fields.find(field => field.key === key)?.label + '.'; this.savingKey = null; this.cdr.markForCheck(); },
      error: () => { this.error = 'Content could not be saved. Check your Admin access and try again.'; this.savingKey = null; this.cdr.markForCheck(); }
    });
  }
}
