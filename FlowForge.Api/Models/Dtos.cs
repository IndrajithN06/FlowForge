namespace FlowForge.Api.Models;

public record CreateWorkflowRequest(string Name, string? Description);

public record UpdateWorkflowRequest(string Name, string? Description);

public record WorkflowResponse(
    Guid Id,
    string Name,
    string? Description,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int VersionCount,
    int RunCount
);
