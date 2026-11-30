namespace FlowForge.Api.Models;

public class Workflow
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<WorkflowVersion> Versions { get; set; } = [];
    public List<WorkflowRun> Runs { get; set; } = [];
}

public class WorkflowVersion
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkflowId { get; set; }
    public int VersionNumber { get; set; }

    // The entire node graph stored as JSON — flexible, no schema migration per node type
    public string Graph { get; set; } = "{}";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Workflow Workflow { get; set; } = null!;
}

public class WorkflowRun
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkflowId { get; set; }
    public Guid VersionId { get; set; }
    public RunStatus Status { get; set; } = RunStatus.Pending;
    public string? InitialInput { get; set; }
    public string? FinalOutput { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    public Workflow Workflow { get; set; } = null!;
    public List<NodeExecution> NodeExecutions { get; set; } = [];
}

public class NodeExecution
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RunId { get; set; }
    public string NodeId { get; set; } = string.Empty;
    public string NodeType { get; set; } = string.Empty;
    public NodeStatus Status { get; set; } = NodeStatus.Pending;

    // Stored as JSONB — full input context this node received
    public string? Input { get; set; }

    // Stored as JSONB — what this node produced
    public string? Output { get; set; }

    public string? ErrorMessage { get; set; }
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    public WorkflowRun Run { get; set; } = null!;
}

public enum RunStatus { Pending, Running, Completed, Failed }
public enum NodeStatus { Pending, Running, Completed, Failed, Skipped }
