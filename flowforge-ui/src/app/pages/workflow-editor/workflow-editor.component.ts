import {
  Component, inject, OnInit, signal, ElementRef, ViewChild, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { WorkflowService } from '../../services/workflow.service';
import {
  GraphNode, GraphEdge, WorkflowGraph, NodeType, NODE_META
} from '../../models/graph.model';

@Component({
  selector: 'app-workflow-editor',
  imports: [CommonModule],
  templateUrl: './workflow-editor.component.html',
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
    .toolbar { display: flex; align-items: center; gap: 1rem; padding: 0.6rem 1rem;
               background: #1e1e2e; color: white; border-bottom: 1px solid #333; flex-shrink: 0; }
    .toolbar h2 { margin: 0; font-size: 1rem; flex: 1; }
    .btn { padding: 0.4rem 1rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 600; }
    .btn-save { background: #6c5ce7; color: white; }
    .btn-back { background: transparent; color: #aaa; border: 1px solid #444; }
    .saved-badge { font-size: 0.75rem; color: #00b894; }
    .body { display: flex; flex: 1; overflow: hidden; }
    .palette { width: 200px; background: #f8f9fa; border-right: 1px solid #ddd;
               padding: 1rem; overflow-y: auto; flex-shrink: 0; }
    .palette h3 { margin: 0 0 0.75rem; font-size: 0.8rem; text-transform: uppercase;
                  color: #888; letter-spacing: 0.05em; }
    .palette-node { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.6rem;
                    border-radius: 6px; margin-bottom: 0.4rem; cursor: grab; border: 1px solid #ddd;
                    background: white; font-size: 0.85rem; user-select: none; }
    .palette-node:hover { border-color: #6c5ce7; }
    .node-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .canvas-wrap { flex: 1; position: relative; overflow: hidden; background: #f0f0f8;
                   background-image: radial-gradient(circle, #ccc 1px, transparent 1px);
                   background-size: 24px 24px; }
    svg.edges { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
    .node { position: absolute; width: 160px; background: white; border-radius: 10px;
            box-shadow: 0 2px 12px rgba(0,0,0,0.12); border: 2px solid transparent;
            cursor: move; user-select: none; }
    .node:hover { border-color: #6c5ce7; box-shadow: 0 4px 20px rgba(108,92,231,0.2); }
    .node.selected { border-color: #6c5ce7; }
    .node-header { display: flex; align-items: center; gap: 0.4rem; padding: 0.5rem 0.6rem;
                   border-radius: 8px 8px 0 0; color: white; font-size: 0.8rem; font-weight: 600; }
    .node-body { padding: 0.5rem 0.6rem; font-size: 0.75rem; color: #555; }
    .node-delete { margin-left: auto; background: none; border: none; cursor: pointer;
                   color: rgba(255,255,255,0.7); font-size: 0.9rem; padding: 0; line-height: 1; }
    .port { position: absolute; width: 12px; height: 12px; border-radius: 50%;
            background: white; border: 2px solid #6c5ce7; cursor: crosshair; }
    .port-out { right: -7px; top: 50%; transform: translateY(-50%); }
    .port-in  { left: -7px;  top: 50%; transform: translateY(-50%); }
    .empty-hint { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
                  text-align: center; color: #bbb; pointer-events: none; }
    .empty-hint p { margin: 0.25rem 0; }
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

    const x1 = src.position.x + 160; // right port
    const y1 = src.position.y + 36;
    const x2 = tgt.position.x;       // left port
    const y2 = tgt.position.y + 36;
    const cx = (x1 + x2) / 2;

    return `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
  }

  nodeColor(type: NodeType): string { return NODE_META[type].color; }
  nodeIcon(type: NodeType): string  { return NODE_META[type].icon; }
  nodeDesc(type: NodeType): string  { return NODE_META[type].description; }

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

  back() { this.router.navigate(['/workflows']); }
}
