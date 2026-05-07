import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { User } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = '/api/auth';
  currentUser = signal<User | null>(null);
  isLoggedIn = signal<boolean>(false);

  constructor(private http: HttpClient, private router: Router) {}

  register(data: { email: string; password: string; first_name: string; last_name: string }): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/register/`, data, { withCredentials: true }).pipe(
      tap(user => { this.currentUser.set(user); this.isLoggedIn.set(true); })
    );
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/login/`, { email, password }, { withCredentials: true }).pipe(
      tap(user => { this.currentUser.set(user); this.isLoggedIn.set(true); })
    );
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout/`, {}, { withCredentials: true }).pipe(
      tap(() => { this.currentUser.set(null); this.isLoggedIn.set(false); this.router.navigate(['/login']); })
    );
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me/`, { withCredentials: true }).pipe(
      tap(user => { this.currentUser.set(user); this.isLoggedIn.set(true); })
    );
  }
}
