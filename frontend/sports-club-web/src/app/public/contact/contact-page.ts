import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { API_BASE_URL } from '../../services/api.config';

const validMobile: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '');
  const digits = value.replace(/\D/g, '');
  return /^\+?[\d\s()-]+$/.test(value) && digits.length >= 10 && digits.length <= 15
    ? null
    : { invalidMobile: true };
};

@Component({
  selector: 'app-contact-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './contact-page.html',
  styleUrl: './contact-page.scss'
})
export class ContactPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  readonly contactForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, validMobile]],
    subject: ['', [Validators.required, Validators.maxLength(160)]],
    message: ['', [Validators.required, Validators.maxLength(2000)]]
  });
  attempted = false;
  submitting = false;
  message = '';
  failed = false;

  submit(): void {
    this.attempted = true;
    this.contactForm.markAllAsTouched();
    if (this.contactForm.invalid || this.submitting) return;
    this.submitting = true;
    this.message = '';
    const payload = this.contactForm.getRawValue();
    this.http.post<{ message: string }>(`${API_BASE_URL}/contact`, payload).subscribe({
      next: (result) => {
        this.submitting = false;
        this.message = result.message;
        this.failed = false;
        this.contactForm.reset();
      },
      error: () => {
        this.submitting = false;
        this.failed = true;
        this.message = 'Your message could not be saved right now. Please try again later.';
      }
    });
  }
}
