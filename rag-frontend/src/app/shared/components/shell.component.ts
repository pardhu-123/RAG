import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ButtonModule],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon"><i class="pi pi-database"></i></div>
          <span class="brand-name">RAG<strong>QA</strong></span>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <i class="pi pi-home"></i><span>Dashboard</span>
          </a>
          <a routerLink="/collections" routerLinkActive="active" class="nav-item">
            <i class="pi pi-folder"></i><span>Collections</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">{{ initial }}</div>
            <div class="user-details">
              <span class="user-name">{{ auth.currentUser()?.first_name }} {{ auth.currentUser()?.last_name }}</span>
              <span class="user-email">{{ auth.currentUser()?.email }}</span>
            </div>
          </div>
          <button class="logout-btn" (click)="logout()">
            <i class="pi pi-sign-out"></i>
          </button>
        </div>
      </aside>

      <main class="main-content">
        <ng-content />
      </main>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; background: #0f1117; }
    .sidebar { width: 240px; min-height: 100vh; background: #161b27; border-right: 1px solid #1e2535; display: flex; flex-direction: column; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; }
    .sidebar-brand { padding: 1.5rem; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #1e2535; }
    .brand-icon { width: 36px; height: 36px; background: linear-gradient(135deg, #2563eb, #4f46e5); border-radius: 9px; display: flex; align-items: center; justify-content: center; color: white; font-size: 1rem; }
    .brand-name { font-size: 1.1rem; color: #f1f5f9; letter-spacing: -0.02em; }
    .brand-name strong { color: #2563eb; }
    .sidebar-nav { flex: 1; padding: 1rem 0.75rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .nav-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.65rem 0.875rem; border-radius: 8px; color: #64748b; text-decoration: none; font-size: 0.875rem; font-weight: 500; transition: all 0.15s; }
    .nav-item:hover { color: #f1f5f9; background: #1e2535; }
    .nav-item.active { color: #f1f5f9; background: rgba(37,99,235,0.15); border-left: 2px solid #2563eb; }
    .nav-item i { font-size: 1rem; width: 18px; }
    .sidebar-footer { padding: 1rem 0.75rem; border-top: 1px solid #1e2535; display: flex; align-items: center; gap: 0.5rem; }
    .user-info { display: flex; align-items: center; gap: 0.625rem; flex: 1; min-width: 0; }
    .user-avatar { width: 32px; height: 32px; background: linear-gradient(135deg, #2563eb, #4f46e5); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 0.75rem; font-weight: 700; flex-shrink: 0; }
    .user-details { min-width: 0; }
    .user-name { display: block; font-size: 0.8rem; font-weight: 600; color: #f1f5f9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-email { display: block; font-size: 0.7rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .logout-btn { background: none; border: none; color: #64748b; cursor: pointer; padding: 0.375rem; border-radius: 6px; transition: all 0.15s; }
    .logout-btn:hover { color: #ef4444; background: rgba(239,68,68,0.1); }
    .main-content { margin-left: 240px; flex: 1; min-height: 100vh; }
  `]
})
export class ShellComponent {
  constructor(public auth: AuthService, private router: Router) {}

  get initial() {
    const u = this.auth.currentUser();
    return u ? u.first_name.charAt(0).toUpperCase() : '?';
  }

  logout() {
    this.auth.logout().subscribe();
  }
}
