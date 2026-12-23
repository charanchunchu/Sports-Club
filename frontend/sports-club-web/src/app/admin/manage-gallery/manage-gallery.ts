import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_BASE_URL } from '../../services/api.config';
import { GalleryItem } from '../../models/club.models';

@Component({ selector: 'app-manage-gallery', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './manage-gallery.html' })
export class ManageGallery implements OnInit {
  @ViewChild('galleryFileInput') galleryFileInput?: ElementRef<HTMLInputElement>;
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly apiUrl = `${API_BASE_URL}/gallery`;
  title = '';
  category = 'Events';
  previewUrl = '';
  selectedFile: File | null = null;
  galleryItems: GalleryItem[] = [];
  deletingPhotoId: number | null = null;
  loading = false;
  uploading = false;
  errorMessage = '';
  successMessage = '';
  searchText = '';
  selectedCategory = 'All';
  editingId: number | null = null;
  editTitle = '';
  editCategory = '';
  savingEdit = false;

  ngOnInit(): void { this.loadGallery(); }
  get categories(): string[] { return [...new Set(this.galleryItems.map(item => item.category).filter(Boolean))].sort(); }
  get filteredItems(): GalleryItem[] {
    const term = this.searchText.trim().toLowerCase();
    return this.galleryItems.filter(item => (!term || item.title.toLowerCase().includes(term) || item.category.toLowerCase().includes(term)) && (this.selectedCategory === 'All' || item.category === this.selectedCategory));
  }

  loadGallery(): void {
    this.loading = true;
    this.http.get<GalleryItem[]>(this.apiUrl).subscribe({
      next: items => { this.galleryItems = items; this.loading = false; this.cdr.markForCheck(); },
      error: error => { this.errorMessage = this.message(error, 'Gallery items could not be loaded.'); this.loading = false; this.cdr.markForCheck(); }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.errorMessage = '';
    if (!file.type.startsWith('image/')) { this.errorMessage = 'Select a valid image file.'; input.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) { this.errorMessage = 'Image size cannot exceed 5 MB.'; input.value = ''; return; }
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => { this.previewUrl = typeof reader.result === 'string' ? reader.result : ''; this.cdr.markForCheck(); };
    reader.onerror = () => { this.errorMessage = 'The image preview could not be loaded.'; this.cdr.markForCheck(); };
    reader.readAsDataURL(file);
  }

  addPhoto(): void {
    if (this.uploading) return;
    if (!this.title.trim() || !this.category.trim() || !this.selectedFile) { this.errorMessage = 'Photo title, category, and image are required.'; return; }
    const formData = new FormData();
    formData.append('Title', this.title.trim()); formData.append('Category', this.category.trim()); formData.append('Image', this.selectedFile);
    this.uploading = true; this.errorMessage = ''; this.successMessage = '';
    this.http.post<GalleryItem>(`${this.apiUrl}/upload`, formData).subscribe({
      next: item => { this.galleryItems = [item, ...this.galleryItems]; this.resetUpload(); this.uploading = false; this.successMessage = 'Photo uploaded to the club gallery.'; this.cdr.markForCheck(); },
      error: error => { this.uploading = false; this.errorMessage = this.message(error, 'Photo upload failed. Check Cloudinary configuration and try again.'); this.cdr.markForCheck(); }
    });
  }

  editItem(item: GalleryItem): void { this.editingId = item.id; this.editTitle = item.title; this.editCategory = item.category; this.errorMessage = ''; }
  cancelEdit(): void { this.editingId = null; this.editTitle = ''; this.editCategory = ''; }
  saveItem(item: GalleryItem): void {
    if (this.savingEdit || !this.editTitle.trim() || !this.editCategory.trim()) { this.errorMessage = 'Title and category are required.'; return; }
    this.savingEdit = true; this.errorMessage = '';
    this.http.put<GalleryItem>(`${this.apiUrl}/${item.id}`, { title: this.editTitle.trim(), category: this.editCategory.trim() }).subscribe({
      next: updated => { this.galleryItems = this.galleryItems.map(row => row.id === updated.id ? updated : row); this.savingEdit = false; this.cancelEdit(); this.successMessage = 'Gallery details updated.'; this.cdr.markForCheck(); },
      error: error => { this.savingEdit = false; this.errorMessage = this.message(error, 'Gallery details could not be saved.'); this.cdr.markForCheck(); }
    });
  }

  deletePhoto(item: GalleryItem): void {
    if (this.deletingPhotoId !== null || !confirm(`Delete “${item.title}” from the gallery? This also deletes its Cloudinary image.`)) return;
    this.deletingPhotoId = item.id; this.errorMessage = ''; this.successMessage = '';
    this.http.delete<void>(`${this.apiUrl}/${item.id}`).subscribe({
      next: () => { this.galleryItems = this.galleryItems.filter(row => row.id !== item.id); this.deletingPhotoId = null; this.successMessage = 'Gallery image deleted.'; this.cdr.markForCheck(); },
      error: error => { this.deletingPhotoId = null; this.errorMessage = this.message(error, 'Image could not be deleted. The gallery record has been retained.'); this.cdr.markForCheck(); }
    });
  }

  private resetUpload(): void { this.title = ''; this.category = 'Events'; this.previewUrl = ''; this.selectedFile = null; if (this.galleryFileInput) this.galleryFileInput.nativeElement.value = ''; }
  private message(error: unknown, fallback: string): string { return error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : fallback; }
}
