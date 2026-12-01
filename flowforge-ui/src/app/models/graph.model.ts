export type NodeType = 'input' | 'output' | 'llm' | 'http' | 'transform' | 'condition';

export interface NodePosition {
  x: number;
  y: number;
}

export interface GraphNode {
  id: string;
  type: NodeType;
  label: string;
  position: NodePosition;
  config: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
}

export interface WorkflowGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export const NODE_META: Record<NodeType, { label: string; color: string; icon: string; description: string }> = {
  input:     { label: 'Input',     color: '#00b894', icon: '→',  description: 'Entry point — accepts initial data' },
  output:    { label: 'Output',    color: '#6c5ce7', icon: '←',  description: 'Final result of the workflow' },
  llm:       { label: 'LLM',       color: '#fd79a8', icon: '🤖', description: 'Call Gemini with a prompt' },
  http:      { label: 'HTTP',      color: '#0984e3', icon: '🌐', description: 'Call any external REST API' },
  transform: { label: 'Transform', color: '#e17055', icon: '⚙',  description: 'Map / filter / reshape data' },
  condition: { label: 'Condition', color: '#fdcb6e', icon: '◇',  description: 'Branch based on a condition' },
};
