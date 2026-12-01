import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styles: `
    .page { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f5f5f5; }
    .card { background: white; border-radius: 12px; padding: 2.5rem; width: 360px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    h1 { margin: 0 0 0.25rem; font-size: 1.5rem; }
    .sub { color: #888; margin-bottom: 2rem; font-size: 0.9rem; }
    .form-group { margin-bottom: 1rem; }
    label { display: block; margin-bottom: 0.4rem; font-weight: 500; font-size: 0.9rem; }
    input { width: 100%; padding: 0.6rem 0.75rem; border: 1px solid #ddd; border-radius: 6px;
            font-size: 0.95rem; box-sizing: border-box; }
    .btn { width: 100%; padding: 0.7rem; border: none; border-radius: 6px; cursor: pointer;
           font-size: 0.95rem; font-weight: 600; }
    .btn-primary { background: #6c5ce7; color: white; }
    .btn-primary:disabled { opacity: 0.6; cursor: default; }
    .toggle { text-align: center; margin-top: 1rem; font-size: 0.9rem; color: #888; }
    .toggle a { color: #6c5ce7; cursor: pointer; }
    .error { color: #d63031; font-size: 0.85rem; margin-bottom: 1rem; }
  `
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  mode: 'login' | 'signup' = 'login';
  email = '';
  password = '';
  loading = false;
  error: string | null = null;

  async submit() {
    this.loading = true;
    this.error = null;
    try {
      const result = this.mode === 'login'
        ? await this.auth.signIn(this.email, this.password)
        : await this.auth.signUp(this.email, this.password);

      if (result.error) {
        this.error = result.error.message;
      } else {
        this.router.navigate(['/workflows']);
      }
    } finally {
      this.loading = false;
    }
  }
}
