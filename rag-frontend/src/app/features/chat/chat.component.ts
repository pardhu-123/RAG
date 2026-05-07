import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { SkeletonModule } from 'primeng/skeleton';
import { SidebarModule } from 'primeng/sidebar';
import { MessageService } from 'primeng/api';
import { ShellComponent } from '../../shared/components/shell.component';
import { ChatService } from '../../core/services/chat.service';
import { CollectionService } from '../../core/services/collection.service';
import { Collection, ChatSession, Message } from '../../shared/models';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ButtonModule, InputTextModule, ToastModule, SkeletonModule, SidebarModule, ShellComponent],
  providers: [MessageService],
  template: `
    <app-shell>
      <div class="chat-layout">
        <!-- Sessions Sidebar -->
        <aside class="sessions-panel">
          <div class="sessions-header">
            <h4>Chat History</h4>
            <button class="new-chat-btn" (click)="newChat()" title="New Chat">
              <i class="pi pi-plus"></i>
            </button>
          </div>
          <div class="sessions-list">
            <div *ngIf="loadingSessions" class="sessions-loading">
              <div *ngFor="let i of [1,2,3]" class="session-skeleton">
                <p-skeleton height="56px" borderRadius="8px" />
              </div>
            </div>
            <div *ngIf="!loadingSessions && sessions.length === 0" class="no-sessions">
              <i class="pi pi-comments"></i>
              <p>No chats yet</p>
            </div>
            <div *ngFor="let s of sessions"
              class="session-item"
              [class.active]="currentSessionId === s.id"
              (click)="loadSession(s)">
              <div class="session-title">{{ s.title || 'Untitled chat' }}</div>
              <div class="session-meta">{{ s.message_count }} messages · {{ s.updated_at | date:'shortDate' }}</div>
            </div>
          </div>
        </aside>

        <!-- Chat Area -->
        <div class="chat-area">
          <div class="chat-topbar">
            <div class="topbar-left">
              <a [routerLink]="['/collections', collectionId]" class="back-link">
                <i class="pi pi-arrow-left"></i>
              </a>
              <div>
                <span class="collection-name">{{ collection?.name }}</span>
                <span class="doc-count">{{ collection?.document_count }} documents</span>
              </div>
            </div>
            <button class="new-chat-btn-top" (click)="newChat()">
              <i class="pi pi-plus"></i> New Chat
            </button>
          </div>

          <!-- Messages -->
          <div class="messages-area" #messagesArea>
            <!-- Empty state -->
            <div *ngIf="messages.length === 0 && !loadingMessages" class="chat-empty">
              <div class="empty-icon"><i class="pi pi-comments"></i></div>
              <h3>Ask anything about your documents</h3>
              <p>I'll search through your collection and provide answers with source references</p>
              <div class="suggestion-chips">
                <span *ngFor="let s of suggestions" class="chip" (click)="sendSuggestion(s)">{{ s }}</span>
              </div>
            </div>

            <!-- Loading skeleton -->
            <div *ngIf="loadingMessages" class="messages-loading">
              <p-skeleton height="60px" borderRadius="12px" styleClass="mb-2" />
              <p-skeleton height="80px" borderRadius="12px" styleClass="mb-2" />
            </div>

            <!-- Messages -->
            <div *ngFor="let msg of messages" class="message" [class]="'msg-' + msg.role">
              <div class="msg-avatar" *ngIf="msg.role === 'assistant'">
                <i class="pi pi-database"></i>
              </div>
              <div class="msg-bubble">
                <div class="msg-content">{{ msg.content }}</div>
                <div *ngIf="msg.sources?.length" class="msg-sources">
                  <div class="sources-label"><i class="pi pi-paperclip"></i> Sources</div>
                  <div *ngFor="let src of msg.sources" class="source-chip">
                    <i class="pi pi-file"></i>
                    {{ src.filename }} · Page {{ src.page }}
                  </div>
                </div>
                <div class="msg-time">{{ msg.created_at | date:'shortTime' }}</div>
              </div>
            </div>

            <!-- Thinking indicator -->
            <div *ngIf="thinking" class="message msg-assistant">
              <div class="msg-avatar"><i class="pi pi-database"></i></div>
              <div class="msg-bubble thinking">
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </div>
            </div>
          </div>

          <!-- Input -->
          <div class="chat-input-area">
            <div class="input-wrapper">
              <input
                pInputText
                [(ngModel)]="question"
                placeholder="Ask a question about your documents..."
                (keydown.enter)="send()"
                [disabled]="thinking"
                class="chat-input"
              />
              <button class="send-btn" (click)="send()" [disabled]="!question.trim() || thinking">
                <i class="pi pi-send"></i>
              </button>
            </div>
            <p class="input-hint">Press Enter to send · RAG-powered answers from your documents</p>
          </div>
        </div>
      </div>
    </app-shell>
    <p-toast />
  `,
  styles: [`
    .chat-layout { display: flex; height: 100vh; overflow: hidden; }
    .sessions-panel { width: 260px; background: #12161f; border-right: 1px solid #1e2535; display: flex; flex-direction: column; flex-shrink: 0; }
    .sessions-header { padding: 1.25rem; border-bottom: 1px solid #1e2535; display: flex; align-items: center; justify-content: space-between; }
    .sessions-header h4 { margin: 0; font-size: 0.875rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }
    .new-chat-btn { background: rgba(37,99,235,0.12); border: none; color: #2563eb; cursor: pointer; padding: 0.35rem 0.5rem; border-radius: 6px; transition: all 0.15s; }
    .new-chat-btn:hover { background: rgba(37,99,235,0.2); }
    .sessions-list { flex: 1; overflow-y: auto; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .sessions-loading { display: flex; flex-direction: column; gap: 0.5rem; }
    .no-sessions { text-align: center; padding: 2rem 1rem; color: #64748b; }
    .no-sessions i { font-size: 2rem; margin-bottom: 0.5rem; display: block; }
    .no-sessions p { font-size: 0.8rem; margin: 0; }
    .session-item { padding: 0.75rem; border-radius: 8px; cursor: pointer; transition: background 0.15s; border: 1px solid transparent; }
    .session-item:hover { background: #1e2535; }
    .session-item.active { background: rgba(37,99,235,0.1); border-color: rgba(37,99,235,0.2); }
    .session-title { font-size: 0.8rem; font-weight: 500; color: #e2e8f0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 0.25rem; }
    .session-meta { font-size: 0.7rem; color: #64748b; }
    .chat-area { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .chat-topbar { padding: 0.875rem 1.5rem; border-bottom: 1px solid #1e2535; display: flex; align-items: center; justify-content: space-between; background: #161b27; }
    .topbar-left { display: flex; align-items: center; gap: 1rem; }
    .back-link { color: #64748b; text-decoration: none; transition: color 0.15s; }
    .back-link:hover { color: #f1f5f9; }
    .collection-name { display: block; font-size: 0.9rem; font-weight: 600; color: #f1f5f9; }
    .doc-count { display: block; font-size: 0.75rem; color: #64748b; }
    .new-chat-btn-top { background: rgba(37,99,235,0.12); border: none; color: #2563eb; cursor: pointer; padding: 0.4rem 0.875rem; border-radius: 6px; font-size: 0.8rem; font-weight: 600; display: flex; align-items: center; gap: 0.35rem; transition: all 0.15s; }
    .new-chat-btn-top:hover { background: rgba(37,99,235,0.2); }
    .messages-area { flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }
    .chat-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 2rem; }
    .empty-icon { width: 64px; height: 64px; background: rgba(37,99,235,0.1); border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 1.75rem; color: #2563eb; margin: 0 auto 1.25rem; }
    .chat-empty h3 { color: #f1f5f9; margin: 0 0 0.5rem; font-size: 1.125rem; }
    .chat-empty p { color: #64748b; margin: 0 0 1.5rem; font-size: 0.875rem; max-width: 380px; }
    .suggestion-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; }
    .chip { background: #1e2535; border: 1px solid #2a3347; color: #94a3b8; padding: 0.4rem 0.875rem; border-radius: 20px; font-size: 0.8rem; cursor: pointer; transition: all 0.15s; }
    .chip:hover { background: rgba(37,99,235,0.12); border-color: #2563eb; color: #2563eb; }
    .message { display: flex; gap: 0.75rem; max-width: 820px; }
    .msg-user { flex-direction: row-reverse; margin-left: auto; }
    .msg-avatar { width: 32px; height: 32px; background: rgba(37,99,235,0.15); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #2563eb; font-size: 0.875rem; flex-shrink: 0; align-self: flex-end; }
    .msg-bubble { background: #161b27; border: 1px solid #1e2535; border-radius: 12px; padding: 0.875rem 1rem; max-width: calc(100% - 44px); }
    .msg-user .msg-bubble { background: rgba(37,99,235,0.12); border-color: rgba(37,99,235,0.2); }
    .msg-content { font-size: 0.875rem; color: #e2e8f0; line-height: 1.6; white-space: pre-wrap; }
    .msg-sources { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid #1e2535; }
    .sources-label { font-size: 0.7rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.35rem; }
    .source-chip { display: inline-flex; align-items: center; gap: 0.35rem; background: rgba(99,102,241,0.1); color: #818cf8; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.7rem; font-weight: 500; margin: 0.2rem 0.25rem 0 0; }
    .msg-time { font-size: 0.7rem; color: #475569; margin-top: 0.5rem; }
    .thinking { display: flex; align-items: center; gap: 0.3rem; padding: 1rem 1.25rem; }
    .dot { width: 6px; height: 6px; background: #2563eb; border-radius: 50%; animation: bounce 1s infinite; }
    .dot:nth-child(2) { animation-delay: 0.15s; }
    .dot:nth-child(3) { animation-delay: 0.3s; }
    @keyframes bounce { 0%, 100% { transform: translateY(0); opacity: 0.5; } 50% { transform: translateY(-4px); opacity: 1; } }
    .chat-input-area { padding: 1rem 1.5rem 1.25rem; border-top: 1px solid #1e2535; background: #161b27; }
    .input-wrapper { display: flex; gap: 0.5rem; }
    .chat-input { flex: 1; background: #0f1117 !important; border-color: #1e2535 !important; color: #f1f5f9 !important; border-radius: 10px !important; padding: 0.75rem 1rem !important; font-size: 0.875rem !important; }
    .chat-input:focus { border-color: #2563eb !important; box-shadow: 0 0 0 2px rgba(37,99,235,0.15) !important; }
    .send-btn { width: 44px; height: 44px; background: linear-gradient(135deg, #2563eb, #4f46e5); border: none; border-radius: 10px; color: white; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: opacity 0.15s; flex-shrink: 0; }
    .send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .send-btn:not(:disabled):hover { opacity: 0.85; }
    .input-hint { font-size: 0.7rem; color: #334155; margin: 0.5rem 0 0; text-align: center; }
    .messages-loading { display: flex; flex-direction: column; gap: 0.75rem; }
    :host ::ng-deep .p-skeleton { background: #1e2535 !important; }
  `]
})
export class ChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesArea') messagesArea!: ElementRef;

  collectionId!: number;
  collection: Collection | null = null;
  sessions: ChatSession[] = [];
  messages: Message[] = [];
  currentSessionId?: number;
  question = '';
  thinking = false;
  loadingSessions = true;
  loadingMessages = false;

  suggestions = [
    'Summarize the main topics in these documents',
    'What are the key findings?',
    'List the most important points'
  ];

  constructor(
    private route: ActivatedRoute,
    private chatSvc: ChatService,
    private colSvc: CollectionService,
    private toast: MessageService
  ) {}

  ngOnInit() {
    this.collectionId = +this.route.snapshot.paramMap.get('id')!;
    this.colSvc.getCollection(this.collectionId).subscribe(col => this.collection = col);
    this.loadSessions();
  }

  ngAfterViewChecked() {
    if (this.messagesArea) {
      const el = this.messagesArea.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  loadSessions() {
    this.loadingSessions = true;
    this.chatSvc.getSessions(this.collectionId).subscribe({
      next: (s) => { this.sessions = s; this.loadingSessions = false; },
      error: () => { this.loadingSessions = false; }
    });
  }

  loadSession(s: ChatSession) {
    this.currentSessionId = s.id;
    this.loadingMessages = true;
    this.chatSvc.getSession(s.id).subscribe({
      next: (session) => { this.messages = session.messages || []; this.loadingMessages = false; },
      error: () => { this.loadingMessages = false; }
    });
  }

  newChat() {
    this.currentSessionId = undefined;
    this.messages = [];
  }

  sendSuggestion(s: string) {
    this.question = s;
    this.send();
  }

  send() {
    const q = this.question.trim();
    if (!q || this.thinking) return;

    const userMsg: Message = { id: Date.now(), role: 'user', content: q, sources: [], created_at: new Date().toISOString() };
    this.messages.push(userMsg);
    this.question = '';
    this.thinking = true;

    this.chatSvc.ask(this.collectionId, q, this.currentSessionId).subscribe({
      next: (res) => {
        this.currentSessionId = res.session_id;
        this.messages.push(res.message);
        this.thinking = false;
        this.loadSessions();
      },
      error: (e) => {
        this.thinking = false;
        const msg = e.error?.detail || 'Failed to get answer';
        this.toast.add({ severity: 'error', summary: 'Error', detail: msg });
        this.messages = this.messages.filter(m => m !== userMsg);
      }
    });
  }
}
