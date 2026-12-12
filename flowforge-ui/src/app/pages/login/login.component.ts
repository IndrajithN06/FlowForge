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
    :host { display: block; min-height: 100vh; overflow: auto; }
    .page {
      display: flex; align-items: center; justify-content: center; min-height: 100vh;
      background: var(--bg);
      background-image:
        radial-gradient(ellipse 80% 60% at 20% 0%, rgba(124,109,245,0.18) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 100%, rgba(0,210,160,0.1) 0%, transparent 60%);
      padding: 2rem;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 2.75rem 2.5rem;
      width: 100%; max-width: 400px;
      box-shadow: var(--shadow), 0 0 0 1px rgba(124,109,245,0.1);
    }
    .logo { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem; }
    .logo-icon {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(135deg, var(--purple), #a855f7);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.1rem;
    }
    h1 { font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; color: var(--text); }
    .sub { color: var(--text2); margin-bottom: 2rem; font-size: 0.875rem; margin-top: 0.4rem; }
    .form-group { margin-bottom: 1.1rem; }
    label { display: block; margin-bottom: 0.5rem; font-weight: 500; font-size: 0.8rem;
            color: var(--text2); text-transform: uppercase; letter-spacing: 0.06em; }
    input {
      width: 100%; padding: 0.7rem 0.9rem;
      background: var(--bg2); border: 1px solid var(--border);
      border-radius: 10px; font-size: 0.95rem; color: var(--text);
      font-family: inherit; transition: border-color 0.2s, box-shadow 0.2s;
    }
    input::placeholder { color: var(--text3); }
    input:focus { outline: none; border-color: var(--purple); box-shadow: 0 0 0 3px rgba(124,109,245,0.2); }
    .btn {
      width: 100%; padding: 0.8rem; border: none; border-radius: 10px;
      cursor: pointer; font-size: 0.95rem; font-weight: 700;
      font-family: inherit; transition: all 0.2s; margin-top: 0.5rem;
    }
    .btn-primary {
      background: linear-gradient(135deg, var(--purple), #9d6df7);
      color: white; box-shadow: 0 4px 15px rgba(124,109,245,0.4);
    }
    .btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(124,109,245,0.5); }
    .btn-primary:active:not(:disabled) { transform: translateY(0); }
    .btn-primary:disabled { opacity: 0.5; cursor: default; }
    .toggle { text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: var(--text2); }
    .toggle a { color: var(--purple-h); cursor: pointer; font-weight: 600; }
    .toggle a:hover { color: var(--purple); }
    .error { color: var(--red); font-size: 0.83rem; margin-bottom: 1rem;
             background: rgba(255,79,107,0.1); border: 1px solid rgba(255,79,107,0.2);
             border-radius: 8px; padding: 0.6rem 0.9rem; }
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
