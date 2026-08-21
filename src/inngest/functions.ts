import { inngest } from "./client";
import OpenAI from "openai";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export const runAiWorkflow = inngest.createFunction(
    {
        id: "run-ai-workflow",
        triggers: [{ event: "workflow/run" }]
    },
    async ({ event, step }) => {
        // Inngest automatically parses the JSON we sent from the frontend!
        const { nodes, edges, startNodeId } = event.data;

        const executionLog = [];
        let currentNodeId = startNodeId;
        let iterations = 0;
        const MAX_STEPS = 10; // Safety catch to prevent infinite loops

        // Loop through the graph until we hit a dead end
        while (currentNodeId && iterations < MAX_STEPS) {
            iterations++;
            const currentNode = nodes.find((n: any) => n.id === currentNodeId);
            if (!currentNode) break;

            const promptText = currentNode.data.prompt;

            // Step.run ensures Inngest remembers this LLM call if the function pauses/retries
            const aiResponse = await step.run(`ask-openai-${currentNodeId}`, async () => {
                const response = await openai.chat.completions.create({
                    model: "gpt-3.5-turbo",
                    messages: [
                        {
                            role: "system",
                            content: "You are a strict decision engine. You must evaluate the user's prompt and respond ONLY with the exact word YES or NO. Do not add any punctuation, explanation, or extra characters."
                        },
                        { role: "user", content: promptText }
                    ],
                    temperature: 0,
                });
                return response.choices[0].message.content?.trim().toUpperCase();
            });

            // Force strict binary formatting
            const decision = aiResponse === "YES" ? "YES" : "NO";

            executionLog.push({
                step: iterations,
                node: promptText,
                decision: decision
            });

            // Find the outgoing wire that matches the AI's decision
            const nextEdge = edges.find(
                (e: any) => e.source === currentNode.id && e.label === decision
            );

            // Move to the next node, or end the loop if no wire exists
            if (nextEdge) {
                currentNodeId = nextEdge.target;
            } else {
                currentNodeId = null;
            }
        }

        return { status: "Workflow Complete", executionLog };
    }
);