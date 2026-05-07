import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChatSession, Message } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private apiUrl = '/api/chat';

  constructor(private http: HttpClient) {}

  getSessions(collectionId: number): Observable<ChatSession[]> {
    return this.http.get<ChatSession[]>(`${this.apiUrl}/collections/${collectionId}/sessions/`, { withCredentials: true });
  }

  getSession(sessionId: number): Observable<ChatSession> {
    return this.http.get<ChatSession>(`${this.apiUrl}/sessions/${sessionId}/`, { withCredentials: true });
  }

  deleteSession(sessionId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/sessions/${sessionId}/`, { withCredentials: true });
  }

  ask(collectionId: number, question: string, sessionId?: number): Observable<{ session_id: number; message: Message }> {
    return this.http.post<{ session_id: number; message: Message }>(
      `${this.apiUrl}/collections/${collectionId}/ask/`,
      { question, session_id: sessionId ?? null },
      { withCredentials: true }
    );
  }
}
