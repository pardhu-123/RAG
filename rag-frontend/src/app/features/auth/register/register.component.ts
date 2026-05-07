import { Component } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, PasswordModule, MessageModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="logo"><i class="pi pi-database"></i></div>
          <h1>RAG<span>QA</span></h1>
          <p>Create your account</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="field-row">
            <div class="field">
              <label>First Name</label>
              <input pInputText formControlName="first_name" placeholder="John" class="w-full" />
            </div>
            <div class="field">
              <label>Last Name</label>
              <input pInputText formControlName="last_name" placeholder="Doe" class="w-full" />
            </div>
          </div>

          <div class="field">
            <label>Email Address</label>
            <input pInputText formControlName="email" type="email" placeholder="you@company.com" class="w-full" />
            <small class="error" *ngIf="form.get('email')?.invalid && form.get('email')?.touched">Valid email required</small>
          </div>

          <div class="field">
            <label>Password</label>
            <p-password formControlName="password" placeholder="Min 8 characters" [toggleMask]="true" styleClass="w-full" inputStyleClass="w-full" />
            <small class="error" *ngIf="form.get('password')?.invalid && form.get('password')?.touched">Minimum 8 characters</small>
          </div>

          <p-message *ngIf="error" severity="error" [text]="error" styleClass="w-full mb-3" />

          <p-button type="submit" label="Create Account" icon="pi pi-user-plus" [loading]="loading" [disabled]="form.invalid" styleClass="w-full auth-btn" />
        </form>

        <div class="auth-footer">
          <span>Already have an account?</span>
          <a routerLink="/login">Sign in</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0f1117; background-image: radial-gradient(ellipse at 20% 50%, rgba(37, 99, 235, 0.08) 0%, transparent 60%); }
    .auth-card { width: 100%; max-width: 440px; padding: 2.5rem; background: #161b27; border: 1px solid #1e2535; border-radius: 16px; box-shadow: 0 24px 64px rgba(0,0,0,0.4); }
    .auth-header { text-align: center; margin-bottom: 2rem; }
    .logo { width: 56px; height: 56px; background: linear-gradient(135deg, #2563eb, #4f46e5); border-radius: 14px; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 1.5rem; color: white; }
    h1 { font-size: 1.75rem; font-weight: 700; color: #f1f5f9; margin: 0 0 0.25rem; font-family: 'Georgia', serif; }
    h1 span { color: #2563eb; }
    .auth-header p { color: #64748b; font-size: 0.875rem; margin: 0; }
    .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .field { margin-bottom: 1.25rem; }
    .field label { display: block; font-size: 0.8rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
    .error { color: #ef4444; font-size: 0.75rem; margin-top: 0.25rem; display: block; }
    :host ::ng-deep .auth-btn { background: linear-gradient(135deg, #2563eb, #4f46e5) !important; border: none !important; font-weight: 600 !important; height: 42px; }
    :host ::ng-deep .p-inputtext { background: #0f1117 !important; border-color: #1e2535 !important; color: #f1f5f9 !important; border-radius: 8px !important; }
    :host ::ng-deep .p-inputtext:focus { border-color: #2563eb !important; box-shadow: 0 0 0 2px rgba(37,99,235,0.2) !important; }
    :host ::ng-deep .p-password { width: 100%; }
    .auth-footer { text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: #64748b; }
    .auth-footer a { color: #2563eb; text-decoration: none; margin-left: 0.35rem; font-weight: 600; }
  `]
})
export class RegisterComponent {
  form = this.fb.group({
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  submit() {
    if (this.form.invalid) return;
    this.loading = true; this.error = '';
    this.auth.register(this.form.value as any).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.email?.[0] || e.error?.detail || 'Registration failed'; this.loading = false; }
    });
  }
}
