import { Handle, Position } from 'reactflow';

export default function PromptNode({ data, isConnectable }: any) {
    return (
        <div className="bg-slate-900 border border-slate-700 rounded-xl w-72 shadow-xl overflow-hidden">
            <Handle type="target" position={Position.Top} isConnectable={isConnectable} className="w-3 h-3 bg-slate-400 border-none" />

            <div className="bg-slate-800 px-4 py-2 border-b border-slate-700">
                <span className="text-slate-200 text-xs font-semibold uppercase tracking-wider">AI Decision Step</span>
            </div>

            <div className="p-4 flex flex-col gap-3">
                <textarea
                    className="nodrag text-sm p-3 bg-slate-950 text-slate-200 border border-slate-700 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-slate-500"
                    defaultValue={data.prompt}
                    onChange={data.onChange}
                    rows={3}
                    placeholder='e.g., "Is this a support request?"'
                />
            </div>

            <Handle type="source" position={Position.Bottom} id="yes" style={{ left: '30%', background: '#10b981', width: '12px', height: '12px', border: 'none' }} isConnectable={isConnectable} />
            <Handle type="source" position={Position.Bottom} id="no" style={{ left: '70%', background: '#ef4444', width: '12px', height: '12px', border: 'none' }} isConnectable={isConnectable} />
        </div>
    );
}