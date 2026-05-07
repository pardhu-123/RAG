import { Component } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, PasswordModule, CardModule, MessageModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="logo">
            <i class="pi pi-database"></i>
          </div>
          <h1>RAG<span>QA</span></h1>
          <p>Intelligent Document Assistant</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="field">
            <label>Email Address</label>
            <input pInputText formControlName="email" type="email" placeholder="you@company.com" class="w-full" />
            <small class="error" *ngIf="form.get('email')?.invalid && form.get('email')?.touched">Valid email required</small>
          </div>

          <div class="field">
            <label>Password</label>
            <p-password formControlName="password" placeholder="Enter password" [feedback]="false" [toggleMask]="true" styleClass="w-full" inputStyleClass="w-full" />
            <small class="error" *ngIf="form.get('password')?.invalid && form.get('password')?.touched">Password required</small>
          </div>

          <p-message *ngIf="error" severity="error" [text]="error" styleClass="w-full mb-3" />

          <p-button
            type="submit"
            label="Sign In"
            icon="pi pi-sign-in"
            [loading]="loading"
            [disabled]="form.invalid"
            styleClass="w-full auth-btn"
          />
        </form>

        <div class="auth-footer">
          <span>Don't have an account?</span>
          <a routerLink="/register">Create account</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0f1117;
      background-image: radial-gradient(ellipse at 20% 50%, rgba(37, 99, 235, 0.08) 0%, transparent 60%),
                        radial-gradient(ellipse at 80% 20%, rgba(99, 102, 241, 0.06) 0%, transparent 50%);
    }
    .auth-card {
      width: 100%;
      max-width: 420px;
      padding: 2.5rem;
      background: #161b27;
      border: 1px solid #1e2535;
      border-radius: 16px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.4);
    }
    .auth-header { text-align: center; margin-bottom: 2rem; }
    .logo {
      width: 56px; height: 56px;
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-radius: 14px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 1rem;
      font-size: 1.5rem; color: white;
    }
    h1 { font-size: 1.75rem; font-weight: 700; color: #f1f5f9; margin: 0 0 0.25rem; font-family: 'Georgia', serif; }
    h1 span { color: #2563eb; }
    .auth-header p { color: #64748b; font-size: 0.875rem; margin: 0; }
    .field { margin-bottom: 1.25rem; }
    .field label { display: block; font-size: 0.8rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
    .error { color: #ef4444; font-size: 0.75rem; margin-top: 0.25rem; display: block; }
    :host ::ng-deep .auth-btn { background: linear-gradient(135deg, #2563eb, #4f46e5) !important; border: none !important; font-weight: 600 !important; height: 42px; }
    :host ::ng-deep .p-inputtext { background: #0f1117 !important; border-color: #1e2535 !important; color: #f1f5f9 !important; border-radius: 8px !important; }
    :host ::ng-deep .p-inputtext:focus { border-color: #2563eb !important; box-shadow: 0 0 0 2px rgba(37,99,235,0.2) !important; }
    :host ::ng-deep .p-password { width: 100%; }
    .auth-footer { text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: #64748b; }
    .auth-footer a { color: #2563eb; text-decoration: none; margin-left: 0.35rem; font-weight: 600; }
    .auth-footer a:hover { text-decoration: underline; }
  `]
})
export class LoginComponent {
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  submit() {
    if (this.form.invalid) return;
    this.loading = true; this.error = '';
    const { email, password } = this.form.value;
    this.auth.login(email!, password!).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.detail || 'Login failed'; this.loading = false; }
    });
  }
}
