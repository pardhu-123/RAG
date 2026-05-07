import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { ButtonModule } from "primeng/button";
import { TagModule } from "primeng/tag";
import { ToastModule } from "primeng/toast";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { FileUploadModule } from "primeng/fileupload";
import { ProgressBarModule } from "primeng/progressbar";
import { SkeletonModule } from "primeng/skeleton";
import { MessageService, ConfirmationService } from "primeng/api";
import { ShellComponent } from "../../../shared/components/shell.component";
import { CollectionService } from "../../../core/services/collection.service";
import { Collection, Document } from "../../../shared/models";

@Component({
  selector: "app-collection-detail",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ButtonModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
    FileUploadModule,
    ProgressBarModule,
    SkeletonModule,
    ShellComponent,
  ],
  providers: [MessageService, ConfirmationService],
  template: `
    <app-shell>
      <div class="page">
        <div class="breadcrumb">
          <a routerLink="/collections">Collections</a>
          <i class="pi pi-chevron-right"></i>
          <span>{{ collection?.name }}</span>
        </div>

        <div class="page-header" *ngIf="collection">
          <div>
            <h2>{{ collection.name }}</h2>
            <p>{{ collection.description || "No description" }}</p>
          </div>
          <p-button
            [routerLink]="['/collections', collection.id, 'chat']"
            label="Chat with Docs"
            icon="pi pi-comments"
            styleClass="primary-btn"
          />
        </div>

        <!-- Upload Zone -->
        <div
          class="upload-zone"
          [class.dragover]="dragOver"
          (dragover)="onDragOver($event)"
          (dragleave)="dragOver = false"
          (drop)="onDrop($event)"
        >
          <input
            type="file"
            #fileInput
            accept=".pdf,.docx"
            multiple
            (change)="onFileSelect($event)"
            style="display:none"
          />
          <i class="pi pi-cloud-upload upload-icon"></i>
          <h4>Drop PDF or DOCX files here</h4>
          <p>
            or
            <span class="browse-link" (click)="fileInput.click()"
              >browse files</span
            >
            · Max 20MB per file
          </p>
        </div>

        <!-- Upload Queue -->
        <div *ngIf="uploadQueue.length" class="upload-queue">
          <div *ngFor="let item of uploadQueue" class="queue-item">
            <i
              class="pi pi-file-pdf"
              *ngIf="item.file.name.endsWith('.pdf')"
            ></i>
            <i class="pi pi-file" *ngIf="!item.file.name.endsWith('.pdf')"></i>
            <span class="file-name">{{ item.file.name }}</span>
            <span class="file-size">{{ formatSize(item.file.size) }}</span>
            <span class="upload-status" [class]="item.status">{{
              item.status
            }}</span>
          </div>
        </div>

        <!-- Documents Table -->
        <div class="section">
          <div class="section-header">
            <h3>
              Documents <span class="count">{{ documents.length }}</span>
            </h3>
            <p-button
              label="Refresh"
              icon="pi pi-refresh"
              styleClass="p-button-text p-button-sm"
              (onClick)="loadDocuments()"
            />
          </div>

          <div *ngIf="loadingDocs" class="doc-list">
            <div *ngFor="let i of [1, 2, 3]" class="doc-row-skeleton">
              <p-skeleton height="52px" borderRadius="8px" />
            </div>
          </div>

          <div
            *ngIf="!loadingDocs && documents.length === 0"
            class="empty-docs"
          >
            <i class="pi pi-file-o"></i>
            <p>No documents yet. Upload a PDF or DOCX to get started.</p>
          </div>

          <div *ngIf="!loadingDocs" class="doc-list">
            <div *ngFor="let doc of documents" class="doc-row">
              <div class="doc-icon">
                <i
                  [class]="
                    doc.mime_type.includes('pdf')
                      ? 'pi pi-file-pdf'
                      : 'pi pi-file-word'
                  "
                ></i>
              </div>
              <div class="doc-info">
                <span class="doc-name">{{ doc.filename }}</span>
                <span class="doc-meta"
                  >{{ formatSize(doc.file_size) }} ·
                  {{ doc.page_count ? doc.page_count + " pages" : "" }} ·
                  {{ doc.created_at | date: "mediumDate" }}</span
                >
              </div>
              <div class="doc-status">
                <span class="status-badge" [class]="'status-' + doc.status">
                  <i [class]="statusIcon(doc.status)"></i>
                  {{ doc.status }}
                </span>
              </div>
              <button
                class="icon-btn danger"
                (click)="deleteDocument(doc)"
                title="Delete"
              >
                <i class="pi pi-trash"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </app-shell>
    <p-toast />
    <p-confirmDialog />
  `,
  styles: [
    `
      .page {
        padding: 2rem;
        max-width: 900px;
      }
      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.8rem;
        color: #64748b;
        margin-bottom: 1.5rem;
      }
      .breadcrumb a {
        color: #2563eb;
        text-decoration: none;
      }
      .breadcrumb i {
        font-size: 0.65rem;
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
      .upload-zone {
        border: 2px dashed #1e2535;
        border-radius: 12px;
        padding: 2.5rem;
        text-align: center;
        transition: all 0.2s;
        cursor: pointer;
        margin-bottom: 1.5rem;
      }
      .upload-zone:hover,
      .upload-zone.dragover {
        border-color: #2563eb;
        background: rgba(37, 99, 235, 0.04);
      }
      .upload-icon {
        font-size: 2.5rem;
        color: #334155;
        margin-bottom: 0.75rem;
        display: block;
      }
      .upload-zone h4 {
        color: #94a3b8;
        margin: 0 0 0.5rem;
        font-size: 1rem;
        font-weight: 600;
      }
      .upload-zone p {
        color: #475569;
        margin: 0;
        font-size: 0.875rem;
      }
      .browse-link {
        color: #2563eb;
        cursor: pointer;
        font-weight: 600;
      }
      .upload-queue {
        background: #161b27;
        border: 1px solid #1e2535;
        border-radius: 10px;
        padding: 0.75rem;
        margin-bottom: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .queue-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-size: 0.8rem;
        color: #94a3b8;
        padding: 0.25rem 0;
      }
      .queue-item i {
        color: #2563eb;
      }
      .file-name {
        flex: 1;
        font-weight: 500;
        color: #f1f5f9;
      }
      .file-size {
        color: #64748b;
      }
      .upload-status {
        padding: 0.15rem 0.5rem;
        border-radius: 20px;
        font-size: 0.7rem;
        font-weight: 600;
      }
      .upload-status.uploading {
        background: rgba(37, 99, 235, 0.15);
        color: #2563eb;
      }
      .upload-status.done {
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
      .upload-status.error {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1rem;
      }
      .section-header h3 {
        font-size: 1rem;
        font-weight: 600;
        color: #f1f5f9;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .count {
        background: rgba(99, 102, 241, 0.15);
        color: #818cf8;
        padding: 0.1rem 0.5rem;
        border-radius: 20px;
        font-size: 0.75rem;
      }
      .doc-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .doc-row {
        background: #161b27;
        border: 1px solid #1e2535;
        border-radius: 10px;
        padding: 0.875rem 1rem;
        display: flex;
        align-items: center;
        gap: 0.875rem;
      }
      .doc-icon {
        width: 36px;
        height: 36px;
        background: rgba(37, 99, 235, 0.1);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #2563eb;
        flex-shrink: 0;
      }
      .doc-info {
        flex: 1;
        min-width: 0;
      }
      .doc-name {
        display: block;
        font-size: 0.875rem;
        font-weight: 500;
        color: #f1f5f9;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .doc-meta {
        display: block;
        font-size: 0.75rem;
        color: #64748b;
        margin-top: 0.1rem;
      }
      .status-badge {
        padding: 0.2rem 0.625rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 0.3rem;
      }
      .status-pending {
        background: rgba(245, 158, 11, 0.1);
        color: #f59e0b;
      }
      .status-processing {
        background: rgba(37, 99, 235, 0.1);
        color: #2563eb;
      }
      .status-ready {
        background: rgba(16, 185, 129, 0.1);
        color: #10b981;
      }
      .status-failed {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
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
      .empty-docs {
        text-align: center;
        padding: 2.5rem;
        color: #64748b;
      }
      .empty-docs i {
        font-size: 2.5rem;
        margin-bottom: 0.75rem;
        display: block;
      }
      :host ::ng-deep .p-skeleton {
        background: #1e2535 !important;
      }
    `,
  ],
})
export class CollectionDetailComponent implements OnInit {
  collection: Collection | null = null;
  documents: Document[] = [];
  loadingDocs = true;
  dragOver = false;
  uploadQueue: { file: File; status: "uploading" | "done" | "error" }[] = [];

  constructor(
    private route: ActivatedRoute,
    private colSvc: CollectionService,
    private toast: MessageService,
    private confirmSvc: ConfirmationService,
  ) {}

  ngOnInit() {
    const id = +this.route.snapshot.paramMap.get("id")!;
    this.colSvc.getCollection(id).subscribe((col) => (this.collection = col));
    this.loadDocuments();
  }

  loadDocuments() {
    const id = +this.route.snapshot.paramMap.get("id")!;
    this.loadingDocs = true;
    this.colSvc.getDocuments(id).subscribe({
      next: (docs) => {
        this.documents = docs;
        this.loadingDocs = false;
      },
      error: () => {
        this.loadingDocs = false;
      },
    });
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.dragOver = true;
  }
  onDrop(e: DragEvent) {
    e.preventDefault();
    this.dragOver = false;
    const files = Array.from(e.dataTransfer?.files || []);
    this.uploadFiles(files);
  }
  onFileSelect(e: Event) {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    this.uploadFiles(files);
  }

  uploadFiles(files: File[]) {
    const id = +this.route.snapshot.paramMap.get("id")!;
    files.forEach((file) => {
      const item = {
        file,
        status: "uploading" as "uploading" | "done" | "error",
      };
      this.uploadQueue.push(item);
      this.colSvc.uploadDocument(id, file).subscribe({
        next: (doc) => {
          item.status = "done";
          this.documents.unshift(doc);
          this.toast.add({
            severity: "success",
            summary: "Uploaded",
            detail: `${file.name} queued for processing`,
          });
          setTimeout(
            () =>
              (this.uploadQueue = this.uploadQueue.filter((q) => q !== item)),
            3000,
          );
        },
        error: () => {
          item.status = "error";
          this.toast.add({
            severity: "error",
            summary: "Error",
            detail: `Failed to upload ${file.name}`,
          });
        },
      });
    });
  }

  deleteDocument(doc: Document) {
    this.confirmSvc.confirm({
      message: `Delete "${doc.filename}"?`,
      header: "Delete Document",
      icon: "pi pi-trash",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => {
        this.colSvc.deleteDocument(doc.id).subscribe({
          next: () => {
            this.documents = this.documents.filter((d) => d.id !== doc.id);
            this.toast.add({
              severity: "success",
              summary: "Deleted",
              detail: "Document deleted",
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

  statusIcon(status: string) {
    const map: any = {
      pending: "pi pi-clock",
      processing: "pi pi-spin pi-spinner",
      ready: "pi pi-check",
      failed: "pi pi-times",
    };
    return map[status] || "pi pi-circle";
  }

  formatSize(bytes: number) {
    if (!bytes) return "—";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }
}
