using System.Net.Http.Json;
using System.Text.Json;
using FlowForge.Api.Data;
using FlowForge.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FlowForge.Api.Services;

public class WorkflowExecutionService(
    AppDbContext db,
    GeminiService gemini,
    IHttpClientFactory httpFactory)
{
    public async Task<WorkflowRun> ExecuteAsync(Guid workflowId, string? initialInput)
    {
        var version = await db.WorkflowVersions
            .Where(v => v.WorkflowId == workflowId)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync()
            ?? throw new InvalidOperationException("No saved version found for this workflow.");

        var run = new WorkflowRun
        {
            WorkflowId = workflowId,
            VersionId = version.Id,
            Status = RunStatus.Running,
            InitialInput = initialInput
        };
        db.WorkflowRuns.Add(run);
        await db.SaveChangesAsync();

        try
        {
            var graph = JsonSerializer.Deserialize<WorkflowGraph>(version.Graph,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                ?? throw new InvalidOperationException("Invalid graph JSON.");

            if (graph.Nodes.Count == 0)
                throw new InvalidOperationException("Workflow has no nodes. Add at least an Input and Output node.");

            var sorted = TopologicalSort(graph);
            var outputs = new Dictionary<string, string>();
            string? finalOutput = null;

            foreach (var node in sorted)
            {
                var nodeInput = GetNodeInput(node, graph.Edges, outputs, initialInput ?? "");
                var exec = new NodeExecution
                {
                    RunId = run.Id,
                    NodeId = node.Id,
                    NodeType = node.Type,
                    Status = NodeStatus.Running,
                    Input = nodeInput
                };
                db.NodeExecutions.Add(exec);
                await db.SaveChangesAsync();

                try
                {
                    var output = await ExecuteNodeAsync(node, nodeInput);
                    outputs[node.Id] = output;
                    exec.Output = output;
                    exec.Status = NodeStatus.Completed;
                    exec.CompletedAt = DateTime.UtcNow;
                    if (node.Type == "output") finalOutput = output;
                }
                catch (Exception ex)
                {
                    exec.Status = NodeStatus.Failed;
                    exec.ErrorMessage = ex.Message;
                    exec.CompletedAt = DateTime.UtcNow;
                    throw;
                }
                finally
                {
                    await db.SaveChangesAsync();
                }
            }

            run.Status = RunStatus.Completed;
            run.FinalOutput = finalOutput ?? outputs.Values.LastOrDefault();
        }
        catch (Exception ex)
        {
            run.Status = RunStatus.Failed;
            run.ErrorMessage = ex.Message;
        }

        run.CompletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        // Reload with node executions for the response
        return await db.WorkflowRuns
            .Include(r => r.NodeExecutions)
            .FirstAsync(r => r.Id == run.Id);
    }

    private static List<GraphNode> TopologicalSort(WorkflowGraph graph)
    {
        var inDegree = graph.Nodes.ToDictionary(n => n.Id, _ => 0);
        var adj = graph.Nodes.ToDictionary(n => n.Id, _ => new List<string>());

        foreach (var edge in graph.Edges)
        {
            if (inDegree.ContainsKey(edge.TargetNodeId)) inDegree[edge.TargetNodeId]++;
            if (adj.ContainsKey(edge.SourceNodeId)) adj[edge.SourceNodeId].Add(edge.TargetNodeId);
        }

        var queue = new Queue<string>(
            inDegree.Where(kv => kv.Value == 0).Select(kv => kv.Key));
        var sorted = new List<GraphNode>();
        var nodeMap = graph.Nodes.ToDictionary(n => n.Id);

        while (queue.Count > 0)
        {
            var id = queue.Dequeue();
            if (!nodeMap.ContainsKey(id)) continue;
            sorted.Add(nodeMap[id]);
            foreach (var next in adj[id])
                if (inDegree.ContainsKey(next) && --inDegree[next] == 0)
                    queue.Enqueue(next);
        }

        // Include any disconnected nodes at the end
        foreach (var node in graph.Nodes.Where(n => sorted.All(s => s.Id != n.Id)))
            sorted.Add(node);

        return sorted;
    }

    private static string GetNodeInput(
        GraphNode node, List<GraphEdge> edges,
        Dictionary<string, string> outputs, string initialInput)
    {
        var incoming = edges.Where(e => e.TargetNodeId == node.Id).ToList();
        if (incoming.Count == 0) return initialInput;

        var parts = incoming
            .Where(e => outputs.ContainsKey(e.SourceNodeId))
            .Select(e => outputs[e.SourceNodeId])
            .ToList();

        return parts.Count > 0 ? string.Join("\n\n", parts) : initialInput;
    }

    private async Task<string> ExecuteNodeAsync(GraphNode node, string input) =>
        node.Type switch
        {
            "input" => input,
            "output" => input,
            "llm" => await ExecuteLlmAsync(node, input),
            "http" => await ExecuteHttpAsync(node, input),
            "transform" => await ExecuteTransformAsync(node, input),
            "condition" => ExecuteCondition(node, input),
            _ => input
        };

    private async Task<string> ExecuteLlmAsync(GraphNode node, string input)
    {
        var prompt = node.GetConfig("prompt").Trim();
        if (string.IsNullOrEmpty(prompt))
            prompt = "Process the following input and return a helpful response:";
        return await gemini.GenerateAsync(prompt, input);
    }

    private async Task<string> ExecuteHttpAsync(GraphNode node, string input)
    {
        var url = node.GetConfig("url").Trim();
        if (string.IsNullOrEmpty(url))
            throw new InvalidOperationException("HTTP node has no URL configured.");

        var method = node.GetConfig("method").Trim().ToUpperInvariant();
        if (string.IsNullOrEmpty(method)) method = "POST";

        var client = httpFactory.CreateClient("external");
        HttpResponseMessage response = method switch
        {
            "GET" => await client.GetAsync(url),
            "PUT" => await client.PutAsJsonAsync(url, new { input }),
            "DELETE" => await client.DeleteAsync(url),
            _ => await client.PostAsJsonAsync(url, new { input })
        };

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync();
    }

    private async Task<string> ExecuteTransformAsync(GraphNode node, string input)
    {
        var instruction = node.GetConfig("instruction").Trim();
        if (string.IsNullOrEmpty(instruction)) return input;

        return await gemini.GenerateAsync(
            $"Transform the input exactly as instructed. Return ONLY the transformed data, no explanation.\nInstruction: {instruction}",
            input);
    }

    private static string ExecuteCondition(GraphNode node, string input)
    {
        var expr = node.GetConfig("expression").Trim();
        if (string.IsNullOrEmpty(expr)) return input;

        var lower = input.ToLower();
        bool result;

        if (expr.StartsWith("contains:", StringComparison.OrdinalIgnoreCase))
            result = lower.Contains(expr[9..].Trim().ToLower());
        else if (expr.StartsWith("equals:", StringComparison.OrdinalIgnoreCase))
            result = lower == expr[7..].Trim().ToLower();
        else
            result = lower.Contains(expr.ToLower());

        return result ? "true" : "false";
    }
}
