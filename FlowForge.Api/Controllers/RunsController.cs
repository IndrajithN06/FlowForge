using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FlowForge.Api.Data;
using FlowForge.Api.Models;
using FlowForge.Api.Services;
using System.Security.Claims;

namespace FlowForge.Api.Controllers;

[ApiController]
[Route("api/workflows/{workflowId:guid}/runs")]
[Authorize]
public class RunsController(AppDbContext db, WorkflowExecutionService executor) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue("sub")
        ?? throw new UnauthorizedAccessException();

    // POST /api/workflows/{id}/runs — start a run (auto-saves latest version graph)
    [HttpPost]
    public async Task<IActionResult> StartRun(Guid workflowId, [FromBody] StartRunRequest req)
    {
        var owns = await db.Workflows.AnyAsync(w => w.Id == workflowId && w.UserId == UserId);
        if (!owns) return NotFound();

        try
        {
            var run = await executor.ExecuteAsync(workflowId, req.Input);
            return Ok(ToDetailResponse(run));
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    // GET /api/workflows/{id}/runs — list last 20 runs
    [HttpGet]
    public async Task<IActionResult> ListRuns(Guid workflowId)
    {
        var owns = await db.Workflows.AnyAsync(w => w.Id == workflowId && w.UserId == UserId);
        if (!owns) return NotFound();

        var runs = await db.WorkflowRuns
            .Where(r => r.WorkflowId == workflowId)
            .OrderByDescending(r => r.StartedAt)
            .Take(20)
            .Select(r => new RunSummaryResponse(
                r.Id, r.Status.ToString(),
                r.StartedAt, r.CompletedAt,
                r.FinalOutput, r.ErrorMessage))
            .ToListAsync();

        return Ok(runs);
    }

    // GET /api/workflows/{id}/runs/{runId} — full run detail with node executions
    [HttpGet("{runId:guid}")]
    public async Task<IActionResult> GetRun(Guid workflowId, Guid runId)
    {
        var owns = await db.Workflows.AnyAsync(w => w.Id == workflowId && w.UserId == UserId);
        if (!owns) return NotFound();

        var run = await db.WorkflowRuns
            .Include(r => r.NodeExecutions)
            .FirstOrDefaultAsync(r => r.Id == runId && r.WorkflowId == workflowId);

        return run is null ? NotFound() : Ok(ToDetailResponse(run));
    }

    private static RunDetailResponse ToDetailResponse(WorkflowRun run) => new(
        run.Id,
        run.Status.ToString(),
        run.InitialInput,
        run.FinalOutput,
        run.ErrorMessage,
        run.StartedAt,
        run.CompletedAt,
        run.NodeExecutions
            .OrderBy(n => n.StartedAt)
            .Select(n => new NodeExecResponse(
                n.NodeId, n.NodeType, n.Status.ToString(),
                n.Input, n.Output, n.ErrorMessage))
            .ToList()
    );
}

public record StartRunRequest(string? Input);

public record RunSummaryResponse(
    Guid Id, string Status,
    DateTime StartedAt, DateTime? CompletedAt,
    string? FinalOutput, string? ErrorMessage);

public record RunDetailResponse(
    Guid Id, string Status,
    string? InitialInput, string? FinalOutput, string? ErrorMessage,
    DateTime StartedAt, DateTime? CompletedAt,
    List<NodeExecResponse> NodeExecutions);

public record NodeExecResponse(
    string NodeId, string NodeType, string Status,
    string? Input, string? Output, string? ErrorMessage);
