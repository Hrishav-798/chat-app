import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  // Login for login component
  login(email: string, password: string){
    return this.http.post<{token: string}>(`${this.apiUrl}/signin`, {email, password})
    .pipe(
      map(result => {
        localStorage.setItem('access_token', result.token);
        console.log('access_token');
         return result;
      })
    );
}
  
  // Signup for the signup component
  signup(name: string, nickName: string, mobNumber: number, email: string, password: string): Observable<boolean> {
    return this.http.post(`${this.apiUrl}/signup`, {name, nickName, mobNumber, email, password})
      .pipe(
        map(result => {
          console.log("User created successfully");
          return true;
        })
      );
  }

  logout() {
    localStorage.removeItem('access_token');
  }

  public get loggedIn(): boolean {
    return (localStorage.getItem('access_token') !== null);
  }
  
 
}