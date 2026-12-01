import { Routes } from '@angular/router';
import { WorkflowsComponent } from './pages/workflows/workflows.component';

export const routes: Routes = [
  { path: '', redirectTo: 'workflows', pathMatch: 'full' },
  { path: 'workflows', component: WorkflowsComponent },
];
