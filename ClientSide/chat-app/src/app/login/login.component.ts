import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { Router, ActivatedRoute } from '@angular/router';
import { first } from 'rxjs/operators';

@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  activeTab: 'login' | 'signup' = 'login';
  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  signupForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });
  isLoading = false;
  loginError = '';
  signupError = '';
  signupSuccess = '';
  showLoginPassword = false;
  showSignupPassword = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    // Redirect if already logged in
    if (this.auth.loggedIn) {
      this.router.navigateByUrl('/chat');
      return;
    }

    // Check query param to auto-switch to signup tab
    this.route.queryParams.pipe(first()).subscribe(params => {
      if (params['tab'] === 'signup') {
        this.activeTab = 'signup';
      }
    });


  }

  switchTab(tab: 'login' | 'signup') {
    this.activeTab = tab;
    this.loginError = '';
    this.signupError = '';
    this.signupSuccess = '';
  }

  get lf() { return this.loginForm.controls; }
  get sf() { return this.signupForm.controls; }

  submitLogin() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.loginError = '';

    this.auth.login(this.lf['email'].value, this.lf['password'].value)
      .pipe(first())
      .subscribe({
        next: (result) => {
          this.isLoading = false;
          this.router.navigateByUrl('/chat', {
            state: { email: result.user?.email, name: result.user?.name }
          });
        },
        error: (err) => {
          this.isLoading = false;
          this.loginError = err?.error?.message || 'Something went wrong. Please try again.';
        }
      });
  }

  submitSignup() {
    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.signupError = '';
    this.signupSuccess = '';

    this.auth.signup(
      this.sf['name'].value,
      this.sf['email'].value,
      this.sf['password'].value
    )
      .pipe(first())
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.signupSuccess = 'Account created! You can now sign in.';
          this.signupForm.reset();
          // Auto-switch to login tab after a moment
          setTimeout(() => this.switchTab('login'), 1500);
        },
        error: (err) => {
          this.isLoading = false;
          this.signupError = err?.error?.message || 'Could not create account. Please try again.';
        }
      });
  }
}