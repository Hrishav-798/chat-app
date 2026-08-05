import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  email: string;
  name: string;
  _id: string;
  exp: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  // Login — stores token and returns decoded user
  login(email: string, password: string) {
    return this.http.post<{ token: string; user: { name: string; email: string; _id: string } }>(
      `${this.apiUrl}/signin`, { email, password }
    ).pipe(
      map(result => {
        localStorage.setItem('access_token', result.token);
        return result;
      })
    );
  }

  // Signup — name, email, password only
  signup(name: string, email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup`, { name, email, password });
  }

  logout() {
    localStorage.removeItem('access_token');
  }

  public get loggedIn(): boolean {
    const token = localStorage.getItem('access_token');
    if (!token) return false;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  // Returns the current user info decoded from the JWT
  getCurrentUser(): { name: string; email: string; _id: string } | null {
    const token = localStorage.getItem('access_token');
    if (!token) return null;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return { name: decoded.name, email: decoded.email, _id: decoded._id };
    } catch {
      return null;
    }
  }

  // Get current user profile from DB
  getProfile(): Observable<any> {
    const token = localStorage.getItem('access_token');
    return this.http.get(`${this.apiUrl}/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  // Update user profile in DB
  updateProfile(name: string, about: string): Observable<any> {
    const token = localStorage.getItem('access_token');
    return this.http.put(`${this.apiUrl}/profile`, { name, about }, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  // Upload image file
  uploadImage(file: File): Observable<any> {
    const token = localStorage.getItem('access_token');
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post(`${this.apiUrl}/upload`, formData, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }
}