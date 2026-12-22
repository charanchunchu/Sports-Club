import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss'
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    rememberMe: [false]
  });
  notice = '';
  isSubmitting = false;
  isError = false;

  submit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.isSubmitting) return;
    this.isSubmitting = true;
    this.notice = '';
    this.isError = false;
    const { email, password } = this.loginForm.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: (user) => {
        this.isSubmitting = false;
        void this.router.navigateByUrl(user.roles.includes('Admin') ? '/admin' : '/dashboard');
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.isError = true;
        this.notice = error instanceof HttpErrorResponse && error.status === 0
          ? 'The club API could not be reached. Check the API URL and server status.'
          : error instanceof HttpErrorResponse && error.status === 429
            ? 'Too many sign-in attempts. Please wait a minute and try again.'
            : 'Email or password is incorrect.';
      }
    });
  }

  forgotPassword(): void {
    this.isError = true;
    this.notice = 'Password reset is unavailable until the club configures a secure email delivery service.';
  }
}
