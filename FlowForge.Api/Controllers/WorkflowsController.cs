using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FlowForge.Api.Data;
using FlowForge.Api.Models;
using System.Security.Claims;

namespace FlowForge.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class WorkflowsController(AppDbContext db) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue("sub")
        ?? throw new UnauthorizedAccessException();

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var workflows = await db.Workflows
            .Where(w => w.UserId == UserId)
            .OrderByDescending(w => w.UpdatedAt)
            .Select(w => new WorkflowResponse(
                w.Id,
                w.Name,
                w.Description,
                w.CreatedAt,
                w.UpdatedAt,
                w.Versions.Count,
                w.Runs.Count
            ))
            .ToListAsync();

        return Ok(workflows);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var workflow = await db.Workflows
            .Where(w => w.Id == id && w.UserId == UserId)
            .Select(w => new WorkflowResponse(
                w.Id,
                w.Name,
                w.Description,
                w.CreatedAt,
                w.UpdatedAt,
                w.Versions.Count,
                w.Runs.Count
            ))
            .FirstOrDefaultAsync();

        return workflow is null ? NotFound() : Ok(workflow);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateWorkflowRequest req)
    {
        var workflow = new Workflow
        {
            Name = req.Name,
            Description = req.Description,
            UserId = UserId
        };

        // Every workflow starts with an empty version 1 (blank canvas)
        var version = new WorkflowVersion
        {
            WorkflowId = workflow.Id,
            VersionNumber = 1,
            Graph = "{\"nodes\":[],\"edges\":[]}"
        };

        db.Workflows.Add(workflow);
        db.WorkflowVersions.Add(version);
        await db.SaveChangesAsync();

        var response = new WorkflowResponse(
            workflow.Id, workflow.Name, workflow.Description,
            workflow.CreatedAt, workflow.UpdatedAt, 1, 0
        );

        return CreatedAtAction(nameof(GetById), new { id = workflow.Id }, response);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateWorkflowRequest req)
    {
        var workflow = await db.Workflows
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == UserId);

        if (workflow is null) return NotFound();

        workflow.Name = req.Name;
        workflow.Description = req.Description;
        workflow.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var workflow = await db.Workflows
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == UserId);

        if (workflow is null) return NotFound();

        db.Workflows.Remove(workflow);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
