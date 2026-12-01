import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WorkflowService, Workflow } from '../../services/workflow.service';

@Component({
  selector: 'app-workflows',
  imports: [CommonModule, FormsModule],
  templateUrl: './workflows.component.html',
  styles: `
    .page { padding: 2rem; max-width: 900px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
    .btn { padding: 0.5rem 1.25rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.95rem; }
    .btn-primary { background: #6c5ce7; color: white; }
    .btn-danger { background: #d63031; color: white; }
    .card { border: 1px solid #ddd; border-radius: 8px; padding: 1.25rem; margin-bottom: 1rem;
            display: flex; justify-content: space-between; align-items: center; }
    .card h3 { margin: 0 0 0.25rem; }
    .meta { font-size: 0.8rem; color: #888; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5);
                      display: flex; align-items: center; justify-content: center; z-index: 100; }
    .modal { background: white; border-radius: 10px; padding: 2rem; min-width: 360px; }
    .form-group { margin-bottom: 1rem; }
    .form-group label { display: block; margin-bottom: 0.4rem; font-weight: 500; }
    .form-group input, .form-group textarea { width: 100%; padding: 0.5rem; border: 1px solid #ccc;
                                               border-radius: 6px; font-size: 0.95rem; box-sizing: border-box; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; }
    .error { color: #d63031; margin-bottom: 1rem; }
    .empty { text-align: center; color: #888; padding: 3rem 0; }
  `
})
export class WorkflowsComponent implements OnInit {
  private svc = inject(WorkflowService);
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
      error: (e) => { this.error.set('Failed to load workflows'); this.loading.set(false); }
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

  delete(id: string) {
    if (!confirm('Delete this workflow? This cannot be undone.')) return;
    this.svc.delete(id).subscribe({
      next: () => this.workflows.update(list => list.filter(w => w.id !== id)),
      error: () => this.error.set('Failed to delete workflow')
    });
  }
}
