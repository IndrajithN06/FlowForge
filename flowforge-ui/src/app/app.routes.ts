import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { WorkflowsComponent } from './pages/workflows/workflows.component';
import { WorkflowEditorComponent } from './pages/workflow-editor/workflow-editor.component';
import { LoginComponent } from './pages/login/login.component';
import { AuthService } from './services/auth.service';

const authGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  // Wait until Supabase session restore is complete before deciding
  return toObservable(auth.loading).pipe(
    filter(loading => !loading),
    take(1),
    map(() => auth.currentUser() ? true : router.createUrlTree(['/login']))
  );
};

export const routes: Routes = [
  { path: '', redirectTo: 'workflows', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'workflows', component: WorkflowsComponent, canActivate: [authGuard] },
  { path: 'workflows/:id', component: WorkflowEditorComponent, canActivate: [authGuard] },
];
