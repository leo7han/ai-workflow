"use client";

import { useState, useCallback, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Panel
} from 'reactflow';
import 'reactflow/dist/style.css';
import PromptNode from './components/PromptNode';

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'prompt',
    position: { x: 300, y: 50 },
    data: { prompt: 'Is this a support request?' }
  },
  {
    id: '2',
    type: 'prompt',
    position: { x: 100, y: 320 },
    data: { prompt: 'Route to Support Team' }
  },
  {
    id: '3',
    type: 'prompt',
    position: { x: 500, y: 320 },
    data: { prompt: 'Route to Sales Team' }
  }
];

const initialEdges: Edge[] = [];

interface LogEntry {
  step: number;
  nodeId: string;
  prompt: string;
  decision: string;
}

export default function WorkflowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const nodeTypes = useMemo(() => ({ prompt: PromptNode }), []);

  const onConnect = useCallback(
    (params: Edge | Connection) => {
      const isYes = params.sourceHandle === 'yes';
      const label = isYes ? 'YES' : 'NO';
      const edgeWithLabel: Edge = {
        ...params,
        id: `e-${params.source}-${params.sourceHandle}-${params.target}`,
        label,
        animated: false,
        style: { stroke: isYes ? '#10b981' : '#ef4444', strokeWidth: 2 }
      };
      setEdges((eds) => addEdge(edgeWithLabel, eds));
    },
    [setEdges]
  );

  const runWorkflow = async () => {
    setIsRunning(true);
    setLogs([]);

    // Reset edge highlights
    setEdges((prev) =>
      prev.map((e) => ({
        ...e,
        animated: false,
        style: { ...e.style, strokeWidth: 2, stroke: e.label === 'YES' ? '#10b981' : '#ef4444' }
      }))
    );

    try {
      const res = await fetch('/api/workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges, startNodeId: '1' })
      });

      const data = await res.json();

      if (data.success) {
        setLogs(data.logs || []);

        // Animate & highlight traversed edges
        if (data.activeEdgeIds?.length > 0) {
          setEdges((prev) =>
            prev.map((e) => {
              const isActive = data.activeEdgeIds.includes(e.id);
              return {
                ...e,
                animated: isActive,
                style: {
                  ...e.style,
                  strokeWidth: isActive ? 4 : 2,
                  stroke: isActive ? (e.label === 'YES' ? '#22c55e' : '#f43f5e') : '#475569'
                }
              };
            })
          );
        }
      } else {
        alert("Error: " + (data.error || "Workflow run failed"));
      }
    } catch (err: any) {
      alert("Execution failed: " + err.message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#0f172a' }}>
      {/* Canvas Area */}
      <div style={{ flexGrow: 1, position: 'relative' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <Background color="#334155" gap={16} />
          <Controls />
          <Panel position="top-right">
            <button
              onClick={runWorkflow}
              disabled={isRunning}
              className={`px-5 py-2.5 rounded-lg shadow-lg font-semibold text-sm transition-all flex items-center gap-2 ${isRunning
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30'
                }`}
            >
              {isRunning ? 'Running AI Engine...' : '▶ Run Workflow'}
            </button>
          </Panel>
        </ReactFlow>
      </div>

      {/* Execution Logs Sidebar */}
      <div className="w-96 bg-slate-900 border-l border-slate-800 flex flex-col h-full shadow-2xl z-10">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-slate-200 text-xs font-bold uppercase tracking-wider">Execution Logs</h2>
          {isRunning && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
        </div>

        <div className="p-4 flex-1 overflow-y-auto font-mono text-xs space-y-3">
          {logs.length === 0 ? (
            <p className="text-slate-500 italic">No execution logs yet. Connect nodes and click "Run Workflow".</p>
          ) : (
            logs.map((log, idx) => (
              <div key={idx} className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-semibold text-slate-300">Step {log.step} (Node #{log.nodeId})</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.decision === 'YES'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                  >
                    {log.decision}
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">"{log.prompt}"</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}