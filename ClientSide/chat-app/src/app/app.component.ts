import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService, Toast } from './toast.service';
import { Subscription } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  toasts: Toast[] = [];
  private toastSub!: Subscription;

  constructor(public auth: AuthService, private router: Router, private toastService: ToastService) {}

  ngOnInit() {
    this.toastSub = this.toastService.toasts$.subscribe(toast => {
      this.toasts.push(toast);
      // Auto-remove after 4s
      setTimeout(() => {
        this.toasts = this.toasts.filter(t => t.id !== toast.id);
      }, 4000);
    });
  }

  ngOnDestroy() {
    this.toastSub?.unsubscribe();
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['login']);
  }
}