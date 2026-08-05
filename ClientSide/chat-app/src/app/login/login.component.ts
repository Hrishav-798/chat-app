import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { Router } from '@angular/router';
import { first } from 'rxjs/operators';

@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent implements OnInit {
  public error_message: string = '';
  public u: string = '';
  loginForm!: FormGroup;

  constructor(private auth: AuthService, private router: Router, private fb: FormBuilder) { }

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  navigateToChat() {
    this.router.navigateByUrl('/chat', { state: this.loginForm.value });
  }

  public submit() {
    this.auth.login(this.loginForm.get('email')!.value, this.loginForm.get('password')!.value)
      .pipe(first())
      .subscribe(
        _result => {
          this.navigateToChat();
          this.router.navigateByUrl('/chat');
        },
        _error => {
          this.error_message = 'Invalid Credentials';
        }
      );
  }
}