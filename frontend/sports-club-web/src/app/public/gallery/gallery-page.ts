import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { GalleryItem } from '../../models/club.models';
import { GalleryService } from '../../services/gallery.service';

@Component({
  selector: 'app-gallery-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gallery-page.html',
  styleUrl: './gallery-page.scss'
})
export class GalleryPage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly galleryService = inject(GalleryService);

  items: GalleryItem[] = [];
  selectedCategory = 'All';
  selectedImage: GalleryItem | null = null;
  loading = false;
  errorMessage = '';

  get categories(): string[] {
    return ['All', ...new Set(this.items.map((item) => item.category).filter(Boolean))];
  }

  get filteredItems(): GalleryItem[] {
    return this.selectedCategory === 'All'
      ? this.items
      : this.items.filter((item) => item.category === this.selectedCategory);
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    this.galleryService.getAll().subscribe({
      next: (items) => { this.items = items; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.errorMessage = 'The gallery could not be loaded right now.'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  showImage(item: GalleryItem): void { this.selectedImage = item; }
  closeImage(): void { this.selectedImage = null; }
}
