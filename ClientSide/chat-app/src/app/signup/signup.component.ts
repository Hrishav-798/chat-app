import { Component } from '@angular/core';
import { AuthService } from '../auth.service';
import { Router } from '@angular/router';
import { first } from 'rxjs/operators';

@Component({
  standalone: false,
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent {
  public email: string = '';
  public mobNumber: number = 0;
  public password: string = '';
  public name: string = '';
  public nickName: string = '';
  public error_message: string = '';
  public success_message: string = '';

  constructor(private auth: AuthService, private router: Router) { }

  public submit() {
    this.auth.signup(this.name, this.nickName, this.mobNumber, this.email, this.password)
      .pipe(first())
      .subscribe(
        _result => {
          this.success_message = 'User Created Successfully';
          this.email = '';
          this.password = '';
          this.mobNumber = 0;
          this.name = '';
          this.nickName = '';
        },
        _err => this.error_message = 'Could not create user'
      );
  }
}