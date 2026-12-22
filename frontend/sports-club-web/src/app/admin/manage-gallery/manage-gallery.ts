
import {
  Component,
  EventEmitter,
  Output,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../services/api.config';
import { GalleryItem } from '../../models/club.models';

@Component({
  selector: 'app-manage-gallery',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './manage-gallery.html',
  styleUrl: './manage-gallery.scss'
})
export class ManageGallery implements OnInit {

  @Output() backToDashboard = new EventEmitter<void>();

  private apiUrl = `${API_BASE_URL}/gallery`;

  title = '';
  category = 'Events';
  previewUrl = '';
  selectedFile: File | null = null;

  galleryItems: GalleryItem[] = [];

  deletingPhotoId: number | null = null;

  loading = false;
  uploading = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loadGallery();
  }

  // Load gallery photos from backend
  loadGallery(): void {
    this.loading = true;

    this.http.get<GalleryItem[]>(this.apiUrl).subscribe({
      next: (items) => {
        this.galleryItems = items;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Gallery loading failed:', error);
        this.loading = false;
        alert('Unable to load gallery photos.');
      }
    });
  }

  // Select and preview image
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should not exceed 5 MB.');
      input.value = '';
      return;
    }

    this.selectedFile = file;

    const reader = new FileReader();

    reader.onload = () => {
      this.previewUrl = reader.result as string;
    };

    reader.readAsDataURL(file);
  }

  // Upload image to Cloudinary through backend
  addPhoto(): void {
  if (this.uploading) return;

  if (!this.title.trim() || !this.selectedFile) {
    alert('Please enter a title and select an image.');
    return;
  }

  const formData = new FormData();
  formData.append('Title', this.title.trim());
  formData.append('Category', this.category);
  formData.append('Image', this.selectedFile);

  this.uploading = true;
  this.cdr.detectChanges();

  this.http.post<GalleryItem>(`${this.apiUrl}/upload`, formData).subscribe({
    next: (item) => {
      this.galleryItems.unshift(item);
      this.title = '';
      this.category = 'Events';
      this.previewUrl = '';
      this.selectedFile = null;
      this.uploading = false;

      const fileInput = document.getElementById('galleryImage') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

      this.cdr.detectChanges();
      alert('Photo uploaded successfully!');
    },
    error: (error) => {
      console.error('Photo upload failed:', error);
      this.uploading = false;
      this.cdr.detectChanges();
      alert('Photo upload failed. Please try again.');
    }
  });
}

  // Delete photo from backend
  deletePhoto(id: number): void {
  if (this.deletingPhotoId !== null) return;

  if (!confirm('Are you sure you want to delete this photo?')) return;

  this.deletingPhotoId = id;
  this.cdr.detectChanges();

  this.http.delete(`${this.apiUrl}/${id}`).subscribe({
    next: () => {
      this.galleryItems = this.galleryItems.filter(item => item.id !== id);
      this.deletingPhotoId = null;
      this.cdr.detectChanges();
      alert('Photo deleted successfully!');
    },
    error: (error) => {
      console.error('Photo deletion failed:', error);
      this.deletingPhotoId = null;
      this.cdr.detectChanges();
      alert('Unable to delete photo.');
    }
  });
}
}
