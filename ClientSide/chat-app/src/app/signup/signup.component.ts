import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-signup',
  template: '<div></div>',
  styles: []
})
export class SignupComponent implements OnInit {
  constructor(private router: Router) {}

  ngOnInit() {
    // Redirect to the combined auth screen with signup tab active
    this.router.navigate(['/login'], { queryParams: { tab: 'signup' }, replaceUrl: true });
  }
}