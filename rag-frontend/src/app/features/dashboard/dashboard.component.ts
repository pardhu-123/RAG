import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { SkeletonModule } from 'primeng/skeleton';
import { ShellComponent } from '../../shared/components/shell.component';
import { CollectionService } from '../../core/services/collection.service';
import { AuthService } from '../../core/services/auth.service';
import { Collection } from '../../shared/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, CardModule, SkeletonModule, ShellComponent],
  template: `
    <app-shell>
      <div class="page">
        <div class="page-header">
          <div>
            <h2>Good {{ greeting }}, {{ auth.currentUser()?.first_name }}!</h2>
            <p>Here's an overview of your RAG workspace.</p>
          </div>
          <p-button routerLink="/collections" label="New Collection" icon="pi pi-plus" styleClass="primary-btn" />
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon blue"><i class="pi pi-folder"></i></div>
            <div class="stat-info">
              <span class="stat-value">{{ collections.length }}</span>
              <span class="stat-label">Collections</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon indigo"><i class="pi pi-file"></i></div>
            <div class="stat-info">
              <span class="stat-value">{{ totalDocs }}</span>
              <span class="stat-label">Documents</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon green"><i class="pi pi-check-circle"></i></div>
            <div class="stat-info">
              <span class="stat-value">{{ readyDocs }}</span>
              <span class="stat-label">Ready to Query</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-header">
            <h3>Recent Collections</h3>
            <a routerLink="/collections" class="see-all">See all →</a>
          </div>

          <div *ngIf="loading" class="collections-grid">
            <div *ngFor="let i of [1,2,3]" class="collection-skeleton">
              <p-skeleton height="120px" borderRadius="12px" />
            </div>
          </div>

          <div *ngIf="!loading && collections.length === 0" class="empty-state">
            <i class="pi pi-folder-open"></i>
            <p>No collections yet. Create one to get started!</p>
            <p-button routerLink="/collections" label="Create Collection" icon="pi pi-plus" styleClass="primary-btn" />
          </div>

          <div *ngIf="!loading" class="collections-grid">
            <a *ngFor="let col of collections.slice(0, 6)" [routerLink]="['/collections', col.id]" class="collection-card">
              <div class="col-icon"><i class="pi pi-folder"></i></div>
              <div class="col-info">
                <h4>{{ col.name }}</h4>
                <p>{{ col.description || 'No description' }}</p>
              </div>
              <div class="col-meta">
                <span class="doc-badge">{{ col.document_count }} docs</span>
                <span class="public-badge" *ngIf="col.is_public">Public</span>
              </div>
            </a>
          </div>
        </div>
      </div>
    </app-shell>
  `,
  styles: [`
    .page { padding: 2rem; max-width: 1100px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 2rem; }
    .page-header h2 { font-size: 1.5rem; font-weight: 700; color: #f1f5f9; margin: 0 0 0.25rem; }
    .page-header p { color: #64748b; margin: 0; font-size: 0.875rem; }
    :host ::ng-deep .primary-btn { background: linear-gradient(135deg, #2563eb, #4f46e5) !important; border: none !important; font-weight: 600 !important; }
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 2rem; }
    .stat-card { background: #161b27; border: 1px solid #1e2535; border-radius: 12px; padding: 1.25rem; display: flex; align-items: center; gap: 1rem; }
    .stat-icon { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.125rem; flex-shrink: 0; }
    .stat-icon.blue { background: rgba(37,99,235,0.15); color: #2563eb; }
    .stat-icon.indigo { background: rgba(99,102,241,0.15); color: #6366f1; }
    .stat-icon.green { background: rgba(16,185,129,0.15); color: #10b981; }
    .stat-value { display: block; font-size: 1.75rem; font-weight: 700; color: #f1f5f9; line-height: 1; }
    .stat-label { display: block; font-size: 0.8rem; color: #64748b; margin-top: 0.25rem; }
    .section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
    .section-header h3 { font-size: 1rem; font-weight: 600; color: #f1f5f9; margin: 0; }
    .see-all { color: #2563eb; text-decoration: none; font-size: 0.875rem; font-weight: 500; }
    .collections-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
    .collection-card { background: #161b27; border: 1px solid #1e2535; border-radius: 12px; padding: 1.25rem; text-decoration: none; display: flex; flex-direction: column; gap: 0.75rem; transition: all 0.2s; cursor: pointer; }
    .collection-card:hover { border-color: #2563eb; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(37,99,235,0.1); }
    .col-icon { width: 40px; height: 40px; background: rgba(37,99,235,0.12); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #2563eb; font-size: 1.1rem; }
    .col-info h4 { margin: 0 0 0.25rem; font-size: 0.9rem; font-weight: 600; color: #f1f5f9; }
    .col-info p { margin: 0; font-size: 0.8rem; color: #64748b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .col-meta { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .doc-badge { background: rgba(99,102,241,0.12); color: #818cf8; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
    .public-badge { background: rgba(16,185,129,0.12); color: #10b981; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
    .empty-state { text-align: center; padding: 3rem; color: #64748b; }
    .empty-state i { font-size: 3rem; margin-bottom: 1rem; display: block; }
    .empty-state p { margin-bottom: 1rem; }
    :host ::ng-deep .p-skeleton { background: #1e2535 !important; }
  `]
})
export class DashboardComponent implements OnInit {
  collections: Collection[] = [];
  loading = true;
  totalDocs = 0;
  readyDocs = 0;

  get greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'morning'; if (h < 17) return 'afternoon'; return 'evening';
  }

  constructor(public auth: AuthService, private colSvc: CollectionService) {}

  ngOnInit() {
    this.colSvc.getCollections().subscribe({
      next: (cols) => {
        this.collections = cols;
        this.totalDocs = cols.reduce((s, c) => s + c.document_count, 0);
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }
}
