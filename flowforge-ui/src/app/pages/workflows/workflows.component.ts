import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WorkflowService, Workflow } from '../../services/workflow.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-workflows',
  imports: [CommonModule, FormsModule],
  templateUrl: './workflows.component.html',
  styles: `
    :host { display: block; min-height: 100vh; overflow: auto; }
    .page {
      min-height: 100vh; background: var(--bg);
      background-image: radial-gradient(ellipse 70% 50% at 50% -10%, rgba(124,109,245,0.15) 0%, transparent 60%);
    }
    /* Header */
    .header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 1.25rem 2.5rem;
      border-bottom: 1px solid var(--border);
      background: rgba(13,13,26,0.8); backdrop-filter: blur(12px);
      position: sticky; top: 0; z-index: 10;
    }
    .brand { display: flex; align-items: center; gap: 0.6rem; }
    .brand-icon {
      width: 32px; height: 32px; border-radius: 8px;
      background: linear-gradient(135deg, var(--purple), #a855f7);
      display: flex; align-items: center; justify-content: center; font-size: 0.9rem;
    }
    .brand h1 { font-size: 1.1rem; font-weight: 800; letter-spacing: -0.02em; }
    .header-actions { display: flex; gap: 0.75rem; align-items: center; }
    /* Content */
    .content { padding: 2rem 3rem; }
    .content-header { margin-bottom: 2rem; display: flex; align-items: flex-end; justify-content: space-between; }
    .content-header h2 { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.02em; }
    .content-header p { color: var(--text2); margin-top: 0.3rem; font-size: 0.875rem; }
    /* Buttons */
    .btn {
      padding: 0.55rem 1.1rem; border: none; border-radius: 8px;
      cursor: pointer; font-size: 0.875rem; font-weight: 600;
      font-family: inherit; transition: all 0.2s; display: inline-flex; align-items: center; gap: 0.4rem;
    }
    .btn-primary {
      background: linear-gradient(135deg, var(--purple), #9d6df7);
      color: white; box-shadow: 0 4px 12px rgba(124,109,245,0.35);
    }
    .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(124,109,245,0.5); }
    .btn-primary:disabled { opacity: 0.5; cursor: default; }
    .btn-ghost { background: transparent; color: var(--text2); border: 1px solid var(--border); }
    .btn-ghost:hover { border-color: var(--text3); color: var(--text); }
    .btn-icon-del {
      background: none; border: none; cursor: pointer; color: var(--text3);
      font-size: 1rem; padding: 0.3rem; border-radius: 6px; transition: all 0.15s; line-height: 1;
    }
    .btn-icon-del:hover { color: var(--red); background: rgba(255,79,107,0.1); }
    /* Grid */
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.25rem; }
    /* Card */
    .card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
      padding: 1.5rem 1.75rem; display: flex; flex-direction: column; gap: 0;
      transition: all 0.22s; cursor: pointer; position: relative; overflow: hidden; min-height: 180px;
    }
    .card::after {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, var(--purple), #a855f7);
      opacity: 0; transition: opacity 0.22s;
    }
    .card:hover { border-color: rgba(124,109,245,0.5); transform: translateY(-3px); box-shadow: 0 12px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(124,109,245,0.15); }
    .card:hover::after { opacity: 1; }
    .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .card-icon {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(135deg, rgba(124,109,245,0.3), rgba(168,85,247,0.2));
      border: 1px solid rgba(124,109,245,0.3);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.1rem; flex-shrink: 0;
    }
    .card h3 { font-size: 1.05rem; font-weight: 700; color: var(--text); line-height: 1.4; margin-bottom: 0.4rem; }
    .card-desc { color: var(--text2); font-size: 0.84rem; line-height: 1.6; flex: 1; margin-bottom: 1.25rem; }
    .card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; border-top: 1px solid var(--border); margin-top: auto; }
    .meta { font-size: 0.78rem; color: var(--text3); display: flex; gap: 1rem; }
    .meta span { display: flex; align-items: center; gap: 0.3rem; }
    .open-hint { font-size: 0.75rem; color: var(--text3); opacity: 0; transition: opacity 0.2s; }
    .card:hover .open-hint { opacity: 1; }
    /* Empty state */
    .empty {
      text-align: center; padding: 5rem 2rem;
      background: var(--surface); border: 1px dashed var(--border); border-radius: 20px;
    }
    .empty-icon { font-size: 3rem; margin-bottom: 1rem; }
    .empty h3 { font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem; }
    .empty p { color: var(--text2); font-size: 0.9rem; margin-bottom: 1.5rem; }
    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; z-index: 100;
    }
    .modal {
      background: var(--surface); border: 1px solid var(--border); border-radius: 20px;
      padding: 2rem; min-width: 400px; max-width: 95vw;
      box-shadow: var(--shadow), 0 0 0 1px rgba(124,109,245,0.1);
    }
    .modal-title { font-size: 1.1rem; font-weight: 700; margin-bottom: 1.5rem; }
    .form-group { margin-bottom: 1.1rem; }
    .form-group label {
      display: block; margin-bottom: 0.5rem; font-weight: 500; font-size: 0.78rem;
      color: var(--text2); text-transform: uppercase; letter-spacing: 0.06em;
    }
    .form-group input, .form-group textarea {
      width: 100%; padding: 0.65rem 0.85rem;
      background: var(--bg2); border: 1px solid var(--border);
      border-radius: 10px; font-size: 0.9rem; color: var(--text);
      font-family: inherit; resize: vertical; transition: border-color 0.2s, box-shadow 0.2s;
    }
    .form-group input::placeholder, .form-group textarea::placeholder { color: var(--text3); }
    .form-group input:focus, .form-group textarea:focus {
      outline: none; border-color: var(--purple); box-shadow: 0 0 0 3px rgba(124,109,245,0.2);
    }
    .modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.5rem; }
    .error {
      color: var(--red); margin-bottom: 1rem; font-size: 0.85rem;
      background: rgba(255,79,107,0.1); border: 1px solid rgba(255,79,107,0.2);
      border-radius: 8px; padding: 0.6rem 0.9rem;
    }
    .loading { text-align: center; padding: 4rem; color: var(--text2); }
  `
})
export class WorkflowsComponent implements OnInit {
  private svc = inject(WorkflowService);
  private auth = inject(AuthService);
  private router = inject(Router);

  workflows = signal<Workflow[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showModal = signal(false);

  newName = '';
  newDesc = '';

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (data) => { this.workflows.set(data); this.loading.set(false); },
      error: (e) => {
        const status = e?.status ?? 0;
        const msg = e?.error?.detail ?? e?.error?.title ?? e?.message ?? '';
        this.error.set(`Failed to load workflows (HTTP ${status}${msg ? ': ' + msg : ''})`);
        this.loading.set(false);
      }
    });
  }

  openModal() {
    this.newName = '';
    this.newDesc = '';
    this.showModal.set(true);
  }

  create() {
    if (!this.newName.trim()) return;
    this.svc.create({ name: this.newName.trim(), description: this.newDesc.trim() || undefined }).subscribe({
      next: (w) => {
        this.workflows.update(list => [w, ...list]);
        this.showModal.set(false);
      },
      error: () => this.error.set('Failed to create workflow')
    });
  }

  openEditor(w: Workflow) {
    this.router.navigate(['/workflows', w.id], { state: { name: w.name } });
  }

  async logout() {
    await this.auth.signOut();
    this.router.navigate(['/login']);
  }

  delete(id: string) {
    if (!confirm('Delete this workflow? This cannot be undone.')) return;
    this.svc.delete(id).subscribe({
      next: () => this.workflows.update(list => list.filter(w => w.id !== id)),
      error: () => this.error.set('Failed to delete workflow')
    });
  }
}
