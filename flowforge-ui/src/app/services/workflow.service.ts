import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Workflow {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  versionCount: number;
  runCount: number;
}

export interface CreateWorkflowRequest {
  name: string;
  description?: string;
}

export interface UpdateWorkflowRequest {
  name: string;
  description?: string;
}

@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/workflows`;

  getAll(): Observable<Workflow[]> {
    return this.http.get<Workflow[]>(this.base);
  }

  getById(id: string): Observable<Workflow> {
    return this.http.get<Workflow>(`${this.base}/${id}`);
  }

  create(req: CreateWorkflowRequest): Observable<Workflow> {
    return this.http.post<Workflow>(this.base, req);
  }

  update(id: string, req: UpdateWorkflowRequest): Observable<void> {
    return this.http.put<void>(`${this.base}/${id}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  getGraph(id: string): Observable<{ graph: string }> {
    return this.http.get<{ graph: string }>(`${this.base}/${id}/graph`);
  }

  saveGraph(id: string, graph: string): Observable<{ versionNumber: number }> {
    return this.http.put<{ versionNumber: number }>(`${this.base}/${id}/graph`, { graph });
  }

  startRun(id: string, input: string): Observable<RunDetailResponse> {
    return this.http.post<RunDetailResponse>(`${this.base}/${id}/runs`, { input });
  }

  getRuns(id: string): Observable<RunSummaryResponse[]> {
    return this.http.get<RunSummaryResponse[]>(`${this.base}/${id}/runs`);
  }
}

export interface RunSummaryResponse {
  id: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  finalOutput: string | null;
  errorMessage: string | null;
}

export interface RunDetailResponse {
  id: string;
  status: string;
  initialInput: string | null;
  finalOutput: string | null;
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
  nodeExecutions: NodeExecResponse[];
}

export interface NodeExecResponse {
  nodeId: string;
  nodeType: string;
  status: string;
  input: string | null;
  output: string | null;
  errorMessage: string | null;
}
