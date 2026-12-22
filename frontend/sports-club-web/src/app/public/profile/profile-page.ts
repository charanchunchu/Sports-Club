import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MemberPortalService } from '../../services/member-portal.service';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss'
})
export class ProfilePage implements OnInit {
  private readonly portal = inject(MemberPortalService);
  private readonly fb = inject(FormBuilder);
  readonly profileForm = this.fb.nonNullable.group({ name: ['', [Validators.required, Validators.maxLength(120)]], mobile: ['', [Validators.required, Validators.maxLength(20)]] });
  readonly passwordForm = this.fb.nonNullable.group({ currentPassword: ['', Validators.required], newPassword: ['', [Validators.required, Validators.minLength(10), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/)]] });
  loading = true;
  saving = false;
  message = '';
  error = false;

  ngOnInit(): void {
    this.portal.getProfile().subscribe({
      next: member => { this.profileForm.patchValue({ name: member.name, mobile: member.mobile }); this.loading = false; },
      error: () => { this.message = 'Your profile could not be loaded.'; this.error = true; this.loading = false; }
    });
  }

  saveProfile(): void {
    this.profileForm.markAllAsTouched();
    if (this.profileForm.invalid || this.saving) return;
    this.saving = true;
    this.portal.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: () => this.complete('Profile updated.', false),
      error: error => this.complete(error instanceof HttpErrorResponse && error.status === 409 ? 'That mobile number is already in use.' : 'Profile update failed.', true)
    });
  }

  changePassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid || this.saving) return;
    const values = this.passwordForm.getRawValue();
    this.saving = true;
    this.portal.changePassword(values.currentPassword, values.newPassword).subscribe({
      next: () => { this.passwordForm.reset(); this.complete('Password changed.', false); },
      error: () => this.complete('Password change failed. Check your current password and password requirements.', true)
    });
  }

  private complete(message: string, error: boolean): void {
    this.message = message;
    this.error = error;
    this.saving = false;
  }
}
