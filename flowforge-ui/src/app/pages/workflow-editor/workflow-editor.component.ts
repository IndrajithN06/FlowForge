import {
  Component, inject, OnInit, signal, ElementRef, ViewChild, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { WorkflowService, RunDetailResponse } from '../../services/workflow.service';
import {
  GraphNode, GraphEdge, WorkflowGraph, NodeType, NODE_META
} from '../../models/graph.model';

@Component({
  selector: 'app-workflow-editor',
  imports: [CommonModule, FormsModule],
  templateUrl: './workflow-editor.component.html',
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; overflow: hidden; background: var(--bg); }

    /* ── Toolbar ── */
    .toolbar {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1.25rem;
      background: var(--bg2); border-bottom: 1px solid var(--border); flex-shrink: 0;
    }
    .toolbar-brand { display: flex; align-items: center; gap: 0.5rem; }
    .toolbar-brand .brand-icon {
      width: 28px; height: 28px; border-radius: 7px;
      background: linear-gradient(135deg, var(--purple), #a855f7);
      display: flex; align-items: center; justify-content: center; font-size: 0.8rem;
    }
    .toolbar h2 { margin: 0; font-size: 0.95rem; font-weight: 700; flex: 1; color: var(--text); }
    .toolbar-sep { width: 1px; height: 20px; background: var(--border); }
    .saved-badge { font-size: 0.75rem; color: var(--green); font-weight: 600; white-space: nowrap; }
    .btn { padding: 0.45rem 1rem; border: none; border-radius: 8px; cursor: pointer; font-size: 0.82rem; font-weight: 600; font-family: inherit; transition: all 0.18s; }
    .btn-back { background: transparent; color: var(--text2); border: 1px solid var(--border); }
    .btn-back:hover { color: var(--text); border-color: var(--text3); }
    .btn-save { background: rgba(124,109,245,0.2); color: var(--purple-h); border: 1px solid rgba(124,109,245,0.3); }
    .btn-save:hover { background: rgba(124,109,245,0.3); }
    .btn-save:disabled { opacity: 0.5; cursor: default; }
    .btn-run  { background: linear-gradient(135deg, var(--green), #00b89a); color: #001a14; box-shadow: 0 3px 10px rgba(0,210,160,0.3); }
    .btn-run:hover { transform: translateY(-1px); box-shadow: 0 5px 14px rgba(0,210,160,0.4); }

    /* ── Body layout ── */
    .body { display: flex; flex: 1; overflow: hidden; }

    /* ── Palette ── */
    .palette {
      width: 210px; background: var(--bg2); border-right: 1px solid var(--border);
      padding: 1rem; overflow-y: auto; flex-shrink: 0; display: flex; flex-direction: column; gap: 0.5rem;
    }
    .palette-section-title {
      font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em;
      color: var(--text3); font-weight: 700; padding: 0.25rem 0;
    }
    .palette-node {
      display: flex; align-items: center; gap: 0.6rem; padding: 0.6rem 0.75rem;
      border-radius: 9px; cursor: grab; border: 1px solid var(--border);
      background: var(--surface); font-size: 0.82rem; color: var(--text);
      user-select: none; transition: all 0.18s; font-weight: 500;
    }
    .palette-node:hover { border-color: rgba(124,109,245,0.5); background: rgba(124,109,245,0.08); }
    .palette-node:active { cursor: grabbing; }
    .node-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .palette-hint { font-size: 0.72rem; color: var(--text3); line-height: 1.4; padding: 0.25rem 0; }

    /* ── Canvas ── */
    .canvas-wrap {
      flex: 1; position: relative; overflow: hidden;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px);
      background-size: 28px 28px;
    }
    svg.edges { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }

    /* ── Nodes ── */
    .node {
      position: absolute; width: 170px;
      background: var(--surface); border-radius: 12px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.4); border: 1.5px solid var(--border);
      cursor: move; user-select: none; transition: border-color 0.15s, box-shadow 0.15s;
    }
    .node:hover { border-color: rgba(124,109,245,0.5); box-shadow: 0 6px 24px rgba(124,109,245,0.2); }
    .node.selected { border-color: var(--purple); box-shadow: 0 0 0 3px rgba(124,109,245,0.2), 0 6px 24px rgba(0,0,0,0.4); }
    .node-header {
      display: flex; align-items: center; gap: 0.4rem; padding: 0.55rem 0.65rem;
      border-radius: 10px 10px 0 0; color: white; font-size: 0.78rem; font-weight: 700;
    }
    .node-body { padding: 0.5rem 0.65rem; font-size: 0.72rem; color: var(--text2); }
    .node-delete {
      margin-left: auto; background: none; border: none; cursor: pointer;
      color: rgba(255,255,255,0.5); font-size: 0.85rem; padding: 0; line-height: 1;
      transition: color 0.15s;
    }
    .node-delete:hover { color: white; }

    /* ── Ports ── */
    .port {
      position: absolute; width: 13px; height: 13px; border-radius: 50%;
      background: var(--bg); border: 2px solid var(--purple); cursor: crosshair;
      transition: border-color 0.15s, background 0.15s;
    }
    .port:hover { background: var(--purple); }
    .port-out { right: -7px; top: 50%; transform: translateY(-50%); }
    .port-in  { left:  -7px; top: 50%; transform: translateY(-50%); }

    /* ── Empty hint ── */
    .empty-hint {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
      text-align: center; color: var(--text3); pointer-events: none;
    }
    .empty-hint .eh-icon { font-size: 2.5rem; margin-bottom: 1rem; opacity: 0.4; }
    .empty-hint p { margin: 0.3rem 0; font-size: 0.875rem; }
    .empty-hint .eh-title { font-weight: 700; color: var(--text2); font-size: 1rem; }

    /* ── Config panel ── */
    .config-panel {
      width: 285px; background: var(--bg2); border-left: 1px solid var(--border);
      padding: 1.1rem; overflow-y: auto; flex-shrink: 0; display: flex; flex-direction: column; gap: 1rem;
    }
    .config-panel-header { display: flex; align-items: center; gap: 0.6rem; }
    .type-badge {
      padding: 0.25rem 0.65rem; border-radius: 999px; color: white;
      font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;
    }
    .config-panel-header button { margin-left: auto; background: none; border: none; cursor: pointer; color: var(--text3); font-size: 1rem; transition: color 0.15s; }
    .config-panel-header button:hover { color: var(--text); }
    .form-group { display: flex; flex-direction: column; gap: 0.4rem; }
    .form-group label { font-size: 0.72rem; font-weight: 700; color: var(--text2); text-transform: uppercase; letter-spacing: 0.06em; }
    .form-group input, .form-group textarea, .form-group select {
      padding: 0.55rem 0.75rem; background: var(--bg); border: 1px solid var(--border);
      border-radius: 9px; font-size: 0.85rem; color: var(--text);
      font-family: inherit; resize: vertical; transition: border-color 0.2s, box-shadow 0.2s;
    }
    .form-group select { appearance: none; cursor: pointer; }
    .form-group input::placeholder, .form-group textarea::placeholder { color: var(--text3); }
    .form-group input:focus, .form-group textarea:focus, .form-group select:focus {
      outline: none; border-color: var(--purple); box-shadow: 0 0 0 3px rgba(124,109,245,0.2);
    }
    .config-hint { font-size: 0.78rem; color: var(--text3); margin: 0; line-height: 1.6; background: var(--bg3); border-radius: 8px; padding: 0.6rem 0.75rem; }
    .config-hint code { background: rgba(124,109,245,0.15); color: var(--purple-h); padding: 0.1em 0.4em; border-radius: 4px; font-size: 0.85em; }
    .config-hint small { display: block; margin-top: 0.3rem; color: var(--text3); }

    /* ── Runs in palette ── */
    .runs-section { margin-top: 0.5rem; border-top: 1px solid var(--border); padding-top: 0.75rem; display: flex; flex-direction: column; gap: 0.4rem; }
    .run-item { font-size: 0.75rem; padding: 0.5rem 0.6rem; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; transition: border-color 0.15s; }
    .run-item:hover { border-color: rgba(124,109,245,0.4); }
    .ri-status { font-weight: 700; }
    .ri-status.ok  { color: var(--green); }
    .ri-status.err { color: var(--red); }
    .run-item-date { color: var(--text3); margin-top: 0.1rem; font-size: 0.7rem; }

    /* ── Run modal ── */
    .run-modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; z-index: 200;
    }
    .run-modal {
      background: var(--surface); border: 1px solid var(--border); border-radius: 20px;
      padding: 2rem; width: 560px; max-width: 95vw; max-height: 90vh; overflow-y: auto;
      display: flex; flex-direction: column; gap: 1.1rem;
      box-shadow: var(--shadow), 0 0 0 1px rgba(124,109,245,0.1);
    }
    .run-modal-header { display: flex; align-items: center; }
    .run-modal-header h2 { margin: 0; font-size: 1.05rem; font-weight: 700; flex: 1; }
    .run-modal-header button { background: none; border: none; cursor: pointer; color: var(--text3); font-size: 1.1rem; transition: color 0.15s; }
    .run-modal-header button:hover { color: var(--text); }
    .modal-label { font-size: 0.72rem; font-weight: 700; color: var(--text2); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.4rem; }
    .run-modal textarea {
      width: 100%; padding: 0.75rem; background: var(--bg); border: 1px solid var(--border);
      border-radius: 10px; font-size: 0.875rem; color: var(--text); font-family: inherit; resize: vertical;
    }
    .run-modal textarea:focus { outline: none; border-color: var(--purple); box-shadow: 0 0 0 3px rgba(124,109,245,0.2); }
    .btn-exec {
      background: linear-gradient(135deg, var(--green), #00b89a); color: #001a14;
      padding: 0.75rem 1.5rem; border: none; border-radius: 10px;
      cursor: pointer; font-size: 0.95rem; font-weight: 700; width: 100%;
      font-family: inherit; transition: all 0.2s; box-shadow: 0 4px 14px rgba(0,210,160,0.3);
    }
    .btn-exec:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(0,210,160,0.4); }
    .btn-exec:disabled { opacity: 0.5; cursor: default; transform: none; }
    .btn-secondary {
      background: var(--bg3); color: var(--text); border: 1px solid var(--border);
      padding: 0.6rem 1.25rem; border-radius: 10px; cursor: pointer; font-size: 0.875rem;
      font-weight: 600; font-family: inherit; transition: all 0.2s; width: 100%;
    }
    .btn-secondary:hover { border-color: var(--text3); }
    .run-status {
      padding: 0.65rem 1rem; border-radius: 10px; font-weight: 700; font-size: 0.875rem;
      display: flex; align-items: center; gap: 0.5rem;
    }
    .run-status.success { background: rgba(0,210,160,0.12); color: var(--green); border: 1px solid rgba(0,210,160,0.25); }
    .run-status.failed  { background: rgba(255,79,107,0.12); color: var(--red);  border: 1px solid rgba(255,79,107,0.25); }
    .final-output {
      background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 1rem;
    }
    .final-output .fo-label { font-size: 0.72rem; font-weight: 700; color: var(--text3); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.6rem; }
    .final-output pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 0.84rem; line-height: 1.6; color: var(--text); }
    .run-error { color: var(--red); font-size: 0.84rem; margin: 0; background: rgba(255,79,107,0.1); border: 1px solid rgba(255,79,107,0.2); border-radius: 8px; padding: 0.6rem 0.9rem; }
    .node-timeline { display: flex; flex-direction: column; gap: 0.5rem; }
    .timeline-label { font-size: 0.72rem; font-weight: 700; color: var(--text3); text-transform: uppercase; letter-spacing: 0.06em; }
    .node-exec-row {
      display: flex; align-items: flex-start; gap: 0.6rem; padding: 0.65rem 0.85rem;
      border-radius: 10px; background: var(--bg3); border: 1px solid var(--border); font-size: 0.8rem;
    }
    .node-exec-row.completed { border-color: rgba(0,210,160,0.3); }
    .node-exec-row.failed    { border-color: rgba(255,79,107,0.3); background: rgba(255,79,107,0.05); }
    .ne-status { font-size: 0.95rem; flex-shrink: 0; }
    .ne-type { font-weight: 700; color: var(--text2); flex-shrink: 0; min-width: 72px; text-transform: capitalize; }
    .ne-output { color: var(--text); flex: 1; overflow: hidden; }
    .ne-error  { color: var(--red); flex: 1; }
  `
})
export class WorkflowEditorComponent implements OnInit {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLDivElement>;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(WorkflowService);

  workflowId = '';
  workflowName = signal('');
  graph = signal<WorkflowGraph>({ nodes: [], edges: [] });
  saving = signal(false);
  saved = signal(false);

  nodeTypes = Object.entries(NODE_META) as [NodeType, typeof NODE_META[NodeType]][];

  // Drag state
  private dragging: { nodeId: string; offsetX: number; offsetY: number } | null = null;
  // Edge drawing state
  private drawingEdge: { sourceId: string } | null = null;
  ghostEdgePath = signal<string | null>(null);
  selectedNodeId: string | null = null;

  // Run modal state
  showRunModal = signal(false);
  runInput = '';
  running = signal(false);
  runResult = signal<RunDetailResponse | null>(null);
  runError = signal<string | null>(null);

  // Run history
  recentRuns = signal<any[]>([]);

  ngOnInit() {
    this.workflowId = this.route.snapshot.paramMap.get('id') ?? '';
    const name = history.state?.name ?? 'Workflow';
    this.workflowName.set(name);

    this.svc.getGraph(this.workflowId).subscribe({
      next: ({ graph }) => {
        try { this.graph.set(JSON.parse(graph)); }
        catch { this.graph.set({ nodes: [], edges: [] }); }
      }
    });

    this.loadRuns();
  }

  loadRuns() {
    this.svc.getRuns(this.workflowId).subscribe({
      next: (runs) => this.recentRuns.set(runs),
      error: () => {}
    });
  }

  // ── Computed selected node ───────────────────────────────────────────────────
  get selectedNode(): GraphNode | null {
    if (!this.selectedNodeId) return null;
    return this.graph().nodes.find(n => n.id === this.selectedNodeId) ?? null;
  }

  // ── Config panel ─────────────────────────────────────────────────────────────
  getConfig(key: string): string {
    return (this.selectedNode?.config[key] as string) ?? '';
  }

  setConfig(key: string, value: string) {
    if (!this.selectedNodeId) return;
    const id = this.selectedNodeId;
    this.graph.update(g => ({
      ...g,
      nodes: g.nodes.map(n =>
        n.id === id ? { ...n, config: { ...n.config, [key]: value } } : n
      )
    }));
  }

  updateNodeLabel(value: string) {
    if (!this.selectedNodeId) return;
    const id = this.selectedNodeId;
    this.graph.update(g => ({
      ...g,
      nodes: g.nodes.map(n => n.id === id ? { ...n, label: value } : n)
    }));
  }

  // ── Palette drop ────────────────────────────────────────────────────────────
  onPaletteDragStart(event: DragEvent, type: NodeType) {
    event.dataTransfer?.setData('nodeType', type);
  }

  onCanvasDragOver(event: DragEvent) { event.preventDefault(); }

  onCanvasDrop(event: DragEvent) {
    event.preventDefault();
    const type = event.dataTransfer?.getData('nodeType') as NodeType;
    if (!type) return;

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event.clientX - rect.left - 80;
    const y = event.clientY - rect.top - 30;

    const node: GraphNode = {
      id: crypto.randomUUID(),
      type,
      label: NODE_META[type].label,
      position: { x, y },
      config: {}
    };
    this.graph.update(g => ({ ...g, nodes: [...g.nodes, node] }));
  }

  // ── Node drag ───────────────────────────────────────────────────────────────
  onNodeMouseDown(event: MouseEvent, nodeId: string) {
    if ((event.target as HTMLElement).classList.contains('port')) return;
    if ((event.target as HTMLElement).classList.contains('node-delete')) return;
    event.stopPropagation();
    event.preventDefault();
    this.selectedNodeId = nodeId;

    const node = this.graph().nodes.find(n => n.id === nodeId)!;
    this.dragging = {
      nodeId,
      offsetX: event.clientX - node.position.x,
      offsetY: event.clientY - node.position.y
    };
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (this.dragging) {
      const { nodeId, offsetX, offsetY } = this.dragging;
      this.graph.update(g => ({
        ...g,
        nodes: g.nodes.map(n =>
          n.id === nodeId
            ? { ...n, position: { x: event.clientX - offsetX, y: event.clientY - offsetY } }
            : n
        )
      }));
    }

    if (this.drawingEdge) {
      const src = this.graph().nodes.find(n => n.id === this.drawingEdge!.sourceId);
      if (!src || !this.canvasRef?.nativeElement) return;

      const rect = this.canvasRef.nativeElement.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const x1 = src.position.x + 160;
      const y1 = src.position.y + 36;
      const cx = (x1 + mx) / 2;
      this.ghostEdgePath.set(`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${my}, ${mx} ${my}`);
    }
  }

  @HostListener('mouseup')
  onMouseUp() {
    this.dragging = null;
    if (this.drawingEdge) {
      this.drawingEdge = null;
      this.ghostEdgePath.set(null);
    }
  }

  onCanvasClick() { this.selectedNodeId = null; }

  // ── Edge drawing ─────────────────────────────────────────────────────────────
  onPortMouseDown(event: MouseEvent, nodeId: string, portType: 'in' | 'out') {
    event.stopPropagation();
    if (portType === 'out') {
      this.drawingEdge = { sourceId: nodeId };
    }
  }

  onPortMouseUp(event: MouseEvent, nodeId: string, portType: 'in' | 'out') {
    event.stopPropagation();
    if (this.drawingEdge && portType === 'in' && this.drawingEdge.sourceId !== nodeId) {
      const alreadyExists = this.graph().edges.some(
        e => e.sourceNodeId === this.drawingEdge!.sourceId && e.targetNodeId === nodeId
      );
      if (!alreadyExists) {
        const edge: GraphEdge = {
          id: crypto.randomUUID(),
          sourceNodeId: this.drawingEdge.sourceId,
          targetNodeId: nodeId
        };
        this.graph.update(g => ({ ...g, edges: [...g.edges, edge] }));
      }
    }
    this.drawingEdge = null;
    this.ghostEdgePath.set(null);
  }

  deleteNode(nodeId: string) {
    this.graph.update(g => ({
      nodes: g.nodes.filter(n => n.id !== nodeId),
      edges: g.edges.filter(e => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId)
    }));
    if (this.selectedNodeId === nodeId) this.selectedNodeId = null;
  }

  deleteEdge(edgeId: string) {
    this.graph.update(g => ({ ...g, edges: g.edges.filter(e => e.id !== edgeId) }));
  }

  // ── Edge SVG path ────────────────────────────────────────────────────────────
  edgePath(edge: GraphEdge): string {
    const src = this.graph().nodes.find(n => n.id === edge.sourceNodeId);
    const tgt = this.graph().nodes.find(n => n.id === edge.targetNodeId);
    if (!src || !tgt) return '';

    const x1 = src.position.x + 160;
    const y1 = src.position.y + 36;
    const x2 = tgt.position.x;
    const y2 = tgt.position.y + 36;
    const cx = (x1 + x2) / 2;

    return `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
  }

  nodeColor(type: NodeType): string { return NODE_META[type].color; }
  nodeIcon(type: NodeType):  string { return NODE_META[type].icon; }
  nodeDesc(type: NodeType):  string { return NODE_META[type].description; }

  // ── Save ─────────────────────────────────────────────────────────────────────
  save() {
    this.saving.set(true);
    const graphJson = JSON.stringify(this.graph());
    this.svc.saveGraph(this.workflowId, graphJson).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
        setTimeout(() => this.saved.set(false), 2000);
      },
      error: () => this.saving.set(false)
    });
  }

  // ── Run modal ─────────────────────────────────────────────────────────────────
  openRunModal() {
    this.runInput = '';
    this.runResult.set(null);
    this.runError.set(null);
    this.showRunModal.set(true);
  }

  closeRunModal() {
    if (this.running()) return;
    this.showRunModal.set(false);
  }

  resetRun() {
    this.runResult.set(null);
    this.runError.set(null);
    this.runInput = '';
  }

  executeRun() {
    this.running.set(true);
    this.runError.set(null);

    // Auto-save first so the API executes the latest graph
    const graphJson = JSON.stringify(this.graph());
    this.svc.saveGraph(this.workflowId, graphJson).subscribe({
      next: () => {
        this.svc.startRun(this.workflowId, this.runInput).subscribe({
          next: (result) => {
            this.runResult.set(result);
            this.running.set(false);
            this.loadRuns();
          },
          error: (err) => {
            this.runError.set(err.error?.error || 'Run failed. Check node configuration.');
            this.running.set(false);
          }
        });
      },
      error: () => {
        this.runError.set('Failed to save graph before running.');
        this.running.set(false);
      }
    });
  }

  viewRun(runId: string) {
    this.svc.startRun; // keep import alive
    // Load past run detail
    this.svc.getRuns(this.workflowId); // placeholder — open modal with that run
    this.openRunModal();
  }

  back() { this.router.navigate(['/workflows']); }
}
