using System.Text.Json;
using System.Text.Json.Serialization;

namespace FlowForge.Api.Models;

public class WorkflowGraph
{
    [JsonPropertyName("nodes")]
    public List<GraphNode> Nodes { get; set; } = [];

    [JsonPropertyName("edges")]
    public List<GraphEdge> Edges { get; set; } = [];
}

public class GraphNode
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("label")]
    public string Label { get; set; } = string.Empty;

    [JsonPropertyName("config")]
    public Dictionary<string, JsonElement> Config { get; set; } = new();

    public string GetConfig(string key) =>
        Config.TryGetValue(key, out var val) && val.ValueKind == JsonValueKind.String
            ? val.GetString() ?? ""
            : "";
}

public class GraphEdge
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("sourceNodeId")]
    public string SourceNodeId { get; set; } = string.Empty;

    [JsonPropertyName("targetNodeId")]
    public string TargetNodeId { get; set; } = string.Empty;
}
