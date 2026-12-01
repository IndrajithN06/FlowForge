using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FlowForge.Api.Data;
using FlowForge.Api.Models;
using System.Security.Claims;

namespace FlowForge.Api.Controllers;

[ApiController]
[Route("api/workflows/{workflowId:guid}/graph")]
[Authorize]
public class WorkflowVersionsController(AppDbContext db) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue("sub")
        ?? throw new UnauthorizedAccessException();

    // GET /api/workflows/{id}/graph — returns the latest version's graph JSON
    [HttpGet]
    public async Task<IActionResult> GetGraph(Guid workflowId)
    {
        var workflow = await db.Workflows
            .FirstOrDefaultAsync(w => w.Id == workflowId && w.UserId == UserId);

        if (workflow is null) return NotFound();

        var version = await db.WorkflowVersions
            .Where(v => v.WorkflowId == workflowId)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync();

        return Ok(new { graph = version?.Graph ?? "{\"nodes\":[],\"edges\":[]}" });
    }

    // PUT /api/workflows/{id}/graph — saves a new version with the updated graph
    [HttpPut]
    public async Task<IActionResult> SaveGraph(Guid workflowId, [FromBody] SaveGraphRequest req)
    {
        var workflow = await db.Workflows
            .FirstOrDefaultAsync(w => w.Id == workflowId && w.UserId == UserId);

        if (workflow is null) return NotFound();

        var latestVersion = await db.WorkflowVersions
            .Where(v => v.WorkflowId == workflowId)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync();

        var newVersion = new WorkflowVersion
        {
            WorkflowId = workflowId,
            VersionNumber = (latestVersion?.VersionNumber ?? 0) + 1,
            Graph = req.Graph
        };

        workflow.UpdatedAt = DateTime.UtcNow;
        db.WorkflowVersions.Add(newVersion);
        await db.SaveChangesAsync();

        return Ok(new { versionNumber = newVersion.VersionNumber });
    }
}

public record SaveGraphRequest(string Graph);
