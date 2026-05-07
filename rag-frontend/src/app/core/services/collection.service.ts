import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Collection, Document } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class CollectionService {
  private apiUrl = '/api/documents';

  constructor(private http: HttpClient) {}

  getCollections(): Observable<Collection[]> {
    return this.http.get<Collection[]>(`${this.apiUrl}/collections/`, { withCredentials: true });
  }

  getCollection(id: number): Observable<Collection> {
    return this.http.get<Collection>(`${this.apiUrl}/collections/${id}/`, { withCredentials: true });
  }

  createCollection(data: { name: string; description: string; is_public: boolean }): Observable<Collection> {
    return this.http.post<Collection>(`${this.apiUrl}/collections/`, data, { withCredentials: true });
  }

  updateCollection(id: number, data: Partial<Collection>): Observable<Collection> {
    return this.http.patch<Collection>(`${this.apiUrl}/collections/${id}/`, data, { withCredentials: true });
  }

  deleteCollection(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/collections/${id}/`, { withCredentials: true });
  }

  getDocuments(collectionId: number): Observable<Document[]> {
    return this.http.get<Document[]>(`${this.apiUrl}/collections/${collectionId}/documents/`, { withCredentials: true });
  }

  uploadDocument(collectionId: number, file: File): Observable<Document> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Document>(`${this.apiUrl}/collections/${collectionId}/documents/upload/`, formData, { withCredentials: true });
  }

  deleteDocument(docId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/documents/${docId}/`, { withCredentials: true });
  }
}
