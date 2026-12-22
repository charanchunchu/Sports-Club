import { CommonModule, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Sport } from '../../models/club.models';
import { SportsService } from '../../services/sports.service';
import { AuthService } from '../../services/auth.service';

const passwordsMatch: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value as string | undefined;
  const confirmation = control.get('confirmPassword')?.value as string | undefined;
  return password === confirmation ? null : { passwordsMismatch: true };
};

const validMobile: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '');
  const digits = value.replace(/\D/g, '');
  return /^\+?[\d\s()-]+$/.test(value) && digits.length >= 10 && digits.length <= 15
    ? null
    : { invalidMobile: true };
};

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.html',
  styleUrl: './register-page.scss'
})
export class RegisterPage implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly sportsService = inject(SportsService);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly registrationForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    mobile: ['', [Validators.required, validMobile]],
    sportId: [0, [Validators.required, Validators.min(1)]],
    password: ['', [Validators.required, Validators.minLength(10), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/)]],
    confirmPassword: ['', Validators.required],
    termsAccepted: [false, Validators.requiredTrue]
  }, { validators: passwordsMatch });

  sports: Sport[] = [];
  loadingSports = false;
  sportsError = '';
  isSubmitting = false;
  registrationComplete = false;
  successMessage = '';
  errorMessage = '';

  ngOnInit(): void {
    const sportId = Number(this.route.snapshot.queryParamMap.get('sport'));
    if (Number.isInteger(sportId) && sportId > 0) this.registrationForm.controls.sportId.setValue(sportId);
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadingSports = true;
    this.sportsService.getAll().subscribe({
      next: (sports) => { this.sports = sports; this.loadingSports = false; this.cdr.markForCheck(); },
      error: () => { this.sportsError = 'Sports could not be loaded. Please try again later.'; this.loadingSports = false; this.cdr.markForCheck(); }
    });
  }

  submit(): void {
    this.registrationForm.markAllAsTouched();
    this.successMessage = '';
    this.errorMessage = '';
    if (this.isSubmitting || this.registrationComplete || this.registrationForm.invalid) return;

    const values = this.registrationForm.getRawValue();
    this.isSubmitting = true;
    this.auth.register({
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      mobile: values.mobile.trim(),
      sportId: values.sportId,
      password: values.password
    }).subscribe({
      next: () => {
        this.registrationComplete = true;
        this.isSubmitting = false;
        this.successMessage = 'Your membership is active. Your account is ready.';
        this.cdr.markForCheck();
        void this.router.navigateByUrl('/dashboard');
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.errorMessage = this.errorText(error);
        this.cdr.markForCheck();
      }
    });
  }

  private errorText(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = (error.error as { message?: unknown } | null)?.message;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'The club API could not be reached. Check the API URL and that the backend is running.';
      if (error.status === 409) return (error.error as { message?: string } | null)?.message ?? 'This email or mobile number is already registered.';
      if (error.status === 400 && Array.isArray((error.error as { errors?: unknown } | null)?.errors)) {
        return ((error.error as { errors: string[] }).errors).join(' ');
      }
    }
    return 'Registration could not be completed. Please try again or contact the club.';
  }
}
