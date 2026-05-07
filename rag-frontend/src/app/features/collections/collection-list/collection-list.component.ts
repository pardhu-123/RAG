import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { FormBuilder, Validators, ReactiveFormsModule } from "@angular/forms";
import { ButtonModule } from "primeng/button";
import { DialogModule } from "primeng/dialog";
import { InputTextModule } from "primeng/inputtext";
import { InputTextareaModule } from "primeng/inputtextarea";
import { CheckboxModule } from "primeng/checkbox";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { ToastModule } from "primeng/toast";
import { SkeletonModule } from "primeng/skeleton";
import { ConfirmationService, MessageService } from "primeng/api";
import { ShellComponent } from "../../../shared/components/shell.component";
import { CollectionService } from "../../../core/services/collection.service";
import { Collection } from "../../../shared/models";

@Component({
  selector: "app-collection-list",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputTextareaModule,
    CheckboxModule,
    ConfirmDialogModule,
    ToastModule,
    SkeletonModule,
    ShellComponent,
  ],
  providers: [ConfirmationService, MessageService],
  template: `
    <app-shell>
      <div class="page">
        <div class="page-header">
          <div>
            <h2>Collections</h2>
            <p>Organize your documents into collections for targeted Q&A</p>
          </div>
          <p-button
            label="New Collection"
            icon="pi pi-plus"
            styleClass="primary-btn"
            (onClick)="showDialog = true"
          />
        </div>

        <div *ngIf="loading" class="grid">
          <div *ngFor="let i of [1, 2, 3, 4, 5, 6]">
            <p-skeleton height="140px" borderRadius="12px" />
          </div>
        </div>

        <div *ngIf="!loading && collections.length === 0" class="empty-state">
          <i class="pi pi-folder-open"></i>
          <h3>No collections yet</h3>
          <p>
            Create a collection to start uploading documents and chatting with
            your data
          </p>
          <p-button
            label="Create First Collection"
            icon="pi pi-plus"
            styleClass="primary-btn"
            (onClick)="showDialog = true"
          />
        </div>

        <div *ngIf="!loading" class="grid">
          <div *ngFor="let col of collections" class="collection-card">
            <div class="card-top">
              <div class="col-icon"><i class="pi pi-folder"></i></div>
              <div class="card-actions">
                <button
                  class="icon-btn danger"
                  (click)="confirmDelete(col)"
                  title="Delete"
                >
                  <i class="pi pi-trash"></i>
                </button>
              </div>
            </div>
            <div class="card-body">
              <h4>{{ col.name }}</h4>
              <p>{{ col.description || "No description provided" }}</p>
            </div>
            <div class="card-footer">
              <span class="doc-badge">{{ col.document_count }} documents</span>
              <span class="public-badge" *ngIf="col.is_public">Public</span>
              <div class="card-btns">
                <p-button
                  [routerLink]="['/collections', col.id]"
                  label="View"
                  icon="pi pi-eye"
                  styleClass="sm-btn"
                />
                <p-button
                  [routerLink]="['/collections', col.id, 'chat']"
                  [queryParams]="{}"
                  label="Chat"
                  icon="pi pi-comments"
                  styleClass="sm-btn-outline"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </app-shell>

    <!-- Create Dialog -->
    <p-dialog
      header="New Collection"
      [(visible)]="showDialog"
      [modal]="true"
      [style]="{ width: '480px' }"
      [draggable]="false"
    >
      <form [formGroup]="form" (ngSubmit)="create()">
        <div class="dialog-field">
          <label>Name *</label>
          <input
            pInputText
            formControlName="name"
            placeholder="e.g. Legal Documents"
            class="w-full"
          />
        </div>
        <div class="dialog-field">
          <label>Description</label>
          <textarea
            pInputTextarea
            formControlName="description"
            placeholder="What's in this collection?"
            rows="3"
            class="w-full"
          ></textarea>
        </div>
        <div class="dialog-field check-field">
          <p-checkbox
            formControlName="is_public"
            [binary]="true"
            inputId="pub"
          />
          <label for="pub">Make this collection public (shareable link)</label>
        </div>
        <div class="dialog-actions">
          <p-button
            type="button"
            label="Cancel"
            styleClass="p-button-text"
            (onClick)="showDialog = false"
          />
          <p-button
            type="submit"
            label="Create"
            icon="pi pi-check"
            styleClass="primary-btn"
            [loading]="creating"
            [disabled]="form.invalid"
          />
        </div>
      </form>
    </p-dialog>

    <p-confirmDialog />
    <p-toast />
  `,
  styles: [
    `
      .page {
        padding: 2rem;
        max-width: 1100px;
      }
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        margin-bottom: 2rem;
      }
      .page-header h2 {
        font-size: 1.5rem;
        font-weight: 700;
        color: #f1f5f9;
        margin: 0 0 0.25rem;
      }
      .page-header p {
        color: #64748b;
        margin: 0;
        font-size: 0.875rem;
      }
      :host ::ng-deep .primary-btn {
        background: linear-gradient(135deg, #2563eb, #4f46e5) !important;
        border: none !important;
        font-weight: 600 !important;
      }
      :host ::ng-deep .sm-btn {
        font-size: 0.75rem !important;
        padding: 0.35rem 0.75rem !important;
        background: rgba(37, 99, 235, 0.15) !important;
        color: #2563eb !important;
        border: none !important;
      }
      :host ::ng-deep .sm-btn-outline {
        font-size: 0.75rem !important;
        padding: 0.35rem 0.75rem !important;
        background: rgba(16, 185, 129, 0.1) !important;
        color: #10b981 !important;
        border: none !important;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
      }
      .collection-card {
        background: #161b27;
        border: 1px solid #1e2535;
        border-radius: 12px;
        padding: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        transition: border-color 0.2s;
      }
      .collection-card:hover {
        border-color: #2563eb33;
      }
      .card-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
      }
      .col-icon {
        width: 40px;
        height: 40px;
        background: rgba(37, 99, 235, 0.12);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #2563eb;
        font-size: 1.1rem;
      }
      .card-actions {
        display: flex;
        gap: 0.5rem;
      }
      .icon-btn {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.35rem;
        border-radius: 6px;
        transition: all 0.15s;
      }
      .icon-btn.danger {
        color: #64748b;
      }
      .icon-btn.danger:hover {
        color: #ef4444;
        background: rgba(239, 68, 68, 0.1);
      }
      .card-body h4 {
        margin: 0 0 0.25rem;
        font-size: 0.9rem;
        font-weight: 600;
        color: #f1f5f9;
      }
      .card-body p {
        margin: 0;
        font-size: 0.8rem;
        color: #64748b;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .card-footer {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex-wrap: wrap;
        margin-top: auto;
      }
      .doc-badge {
        background: rgba(99, 102, 241, 0.12);
        color: #818cf8;
        padding: 0.2rem 0.6rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .public-badge {
        background: rgba(16, 185, 129, 0.12);
        color: #10b981;
        padding: 0.2rem 0.6rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .card-btns {
        margin-left: auto;
        display: flex;
        gap: 0.5rem;
      }
      .empty-state {
        text-align: center;
        padding: 4rem 2rem;
        color: #64748b;
      }
      .empty-state i {
        font-size: 3.5rem;
        margin-bottom: 1rem;
        display: block;
      }
      .empty-state h3 {
        color: #f1f5f9;
        font-size: 1.125rem;
        margin: 0 0 0.5rem;
      }
      .empty-state p {
        margin: 0 0 1.5rem;
        max-width: 400px;
        margin-left: auto;
        margin-right: auto;
      }
      .dialog-field {
        margin-bottom: 1.25rem;
      }
      .dialog-field label {
        display: block;
        font-size: 0.8rem;
        font-weight: 600;
        color: #94a3b8;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.5rem;
      }
      .check-field {
        display: flex;
        align-items: center;
        gap: 0.625rem;
      }
      .check-field label {
        text-transform: none;
        letter-spacing: normal;
        margin-bottom: 0;
        color: #cbd5e1;
        font-size: 0.875rem;
      }
      .dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        margin-top: 1.5rem;
      }
      :host ::ng-deep .p-dialog {
        background: #161b27 !important;
        border: 1px solid #1e2535 !important;
      }
      :host ::ng-deep .p-dialog-header {
        background: #161b27 !important;
        color: #f1f5f9 !important;
        border-bottom: 1px solid #1e2535 !important;
      }
      :host ::ng-deep .p-dialog-content {
        background: #161b27 !important;
      }
      :host ::ng-deep .p-inputtext,
      :host ::ng-deep textarea {
        background: #0f1117 !important;
        border-color: #1e2535 !important;
        color: #f1f5f9 !important;
        border-radius: 8px !important;
      }
      :host ::ng-deep .p-skeleton {
        background: #1e2535 !important;
      }
    `,
  ],
})
export class CollectionListComponent implements OnInit {
  collections: Collection[] = [];
  loading = true;
  showDialog = false;
  creating = false;

  form = this.fb.group({
    name: ["", Validators.required],
    description: [""],
    is_public: [false],
  });

  constructor(
    private fb: FormBuilder,
    private colSvc: CollectionService,
    private confirmSvc: ConfirmationService,
    private toast: MessageService,
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.colSvc.getCollections().subscribe({
      next: (cols) => {
        this.collections = cols;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  create() {
    if (this.form.invalid) return;
    this.creating = true;
    this.colSvc.createCollection(this.form.value as any).subscribe({
      next: (col) => {
        this.collections.unshift(col);
        this.showDialog = false;
        this.form.reset({ is_public: false });
        this.creating = false;
        this.toast.add({
          severity: "success",
          summary: "Created",
          detail: `Collection "${col.name}" created`,
        });
      },
      error: () => {
        this.creating = false;
        this.toast.add({
          severity: "error",
          summary: "Error",
          detail: "Failed to create collection",
        });
      },
    });
  }

  confirmDelete(col: Collection) {
    this.confirmSvc.confirm({
      message: `Delete "${col.name}"? This will also delete all documents and chat history.`,
      header: "Delete Collection",
      icon: "pi pi-trash",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => {
        this.colSvc.deleteCollection(col.id).subscribe({
          next: () => {
            this.collections = this.collections.filter((c) => c.id !== col.id);
            this.toast.add({
              severity: "success",
              summary: "Deleted",
              detail: "Collection deleted",
            });
          },
          error: () =>
            this.toast.add({
              severity: "error",
              summary: "Error",
              detail: "Failed to delete",
            }),
        });
      },
    });
  }
}
