using Microsoft.EntityFrameworkCore;
using FlowForge.Api.Models;

namespace FlowForge.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Workflow> Workflows => Set<Workflow>();
    public DbSet<WorkflowVersion> WorkflowVersions => Set<WorkflowVersion>();
    public DbSet<WorkflowRun> WorkflowRuns => Set<WorkflowRun>();
    public DbSet<NodeExecution> NodeExecutions => Set<NodeExecution>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Workflow>(e =>
        {
            e.HasKey(w => w.Id);
            e.Property(w => w.Name).IsRequired().HasMaxLength(200);
            e.Property(w => w.UserId).IsRequired();
            e.HasMany(w => w.Versions).WithOne(v => v.Workflow).HasForeignKey(v => v.WorkflowId);
            e.HasMany(w => w.Runs).WithOne(r => r.Workflow).HasForeignKey(r => r.WorkflowId);
        });

        modelBuilder.Entity<WorkflowVersion>(e =>
        {
            e.HasKey(v => v.Id);
            e.Property(v => v.Graph).IsRequired().HasColumnType("jsonb");
        });

        modelBuilder.Entity<WorkflowRun>(e =>
        {
            e.HasKey(r => r.Id);
            e.Property(r => r.Status).HasConversion<string>();
            e.HasMany(r => r.NodeExecutions).WithOne(n => n.Run).HasForeignKey(n => n.RunId);
        });

        modelBuilder.Entity<NodeExecution>(e =>
        {
            e.HasKey(n => n.Id);
            e.Property(n => n.Status).HasConversion<string>();
            e.Property(n => n.Input).HasColumnType("jsonb");
            e.Property(n => n.Output).HasColumnType("jsonb");
        });
    }
}
