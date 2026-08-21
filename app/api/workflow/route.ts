import { NextResponse } from "next/server";
import { inngest } from "../../../src/inngest/client";

export async function POST(request: Request) {
    try {
        const { nodes, edges, startNodeId = '1' } = await request.json();

        // 1. Send background event to Inngest
        await inngest.send({
            name: "workflow/run",
            data: { nodes, edges, startNodeId },
        });

        // 2. Traversal engine for UI feedback
        const logs: Array<{ step: number; nodeId: string; prompt: string; decision: string; edgeId?: string }> = [];
        const activeEdgeIds: string[] = [];
        const activeNodeIds: string[] = [];

        let currentNodeId: string | null = startNodeId;
        let stepCount = 0;
        const MAX_STEPS = 10;

        while (currentNodeId && stepCount < MAX_STEPS) {
            stepCount++;
            activeNodeIds.push(currentNodeId);

            const currentNode = nodes.find((n: any) => n.id === currentNodeId);
            if (!currentNode) break;

            const promptText = currentNode.data?.prompt || "Empty prompt";

            // TEMPORARY STUB MODE: Bypass OpenAI to avoid 429 errors and save money
            // We simply look for the word "support" to decide YES or NO.
            const rawDecision = promptText.toLowerCase().includes("support") ? "YES" : "NO";
            const decision = rawDecision;

            // Add a 1-second delay to simulate network latency so your UI button shows the "Running" state
            await new Promise((resolve) => setTimeout(resolve, 1000));

            const matchedEdge = edges.find(
                (e: any) => e.source === currentNode.id && e.label === decision
            );

            if (matchedEdge) {
                activeEdgeIds.push(matchedEdge.id);
                logs.push({
                    step: stepCount,
                    nodeId: currentNode.id,
                    prompt: promptText,
                    decision,
                    edgeId: matchedEdge.id,
                });
                currentNodeId = matchedEdge.target;
            } else {
                logs.push({
                    step: stepCount,
                    nodeId: currentNode.id,
                    prompt: promptText,
                    decision,
                });
                currentNodeId = null;
            }
        }

        return NextResponse.json({
            success: true,
            logs,
            activeEdgeIds,
            activeNodeIds,
        });
    } catch (error: any) {
        return NextResponse.json(
            { success: false, error: error.message || "Failed to execute workflow" },
            { status: 500 }
        );
    }
}