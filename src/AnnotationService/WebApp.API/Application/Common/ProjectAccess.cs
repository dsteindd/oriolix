namespace WebApp.API.Application.Common;

public enum ProjectPermission
{
    /// <summary>Read the project, its files and annotations. Members and admins.</summary>
    View,

    /// <summary>Upload files, annotate and classify. Members.</summary>
    Contribute,

    /// <summary>Edit, share or delete the project and delete its files. The owner.</summary>
    Manage
}

/// <summary>The one place that decides who may do what with a project and everything that belongs to it.</summary>
public interface IProjectAccess
{
    Task EnsureProjectAsync(Guid projectId, ProjectPermission permission, CancellationToken cancellationToken);
    Task EnsureFileAsync(Guid fileId, ProjectPermission permission, CancellationToken cancellationToken);
}

public class ProjectAccess(ApplicationDbContext context, IUserContextAccessor user) : IProjectAccess
{
    public async Task EnsureProjectAsync(
        Guid projectId,
        ProjectPermission permission,
        CancellationToken cancellationToken)
    {
        var userId = user.UserId;
        var relation = await context.Projects
            .Where(p => p.Id == projectId)
            .Select(p => new Relation(p.OwnerId == userId, p.Members.Any(m => m.UserId == userId)))
            .SingleOrNotFoundAsync("Project", projectId, cancellationToken);

        Ensure(relation, permission);
    }

    public async Task EnsureFileAsync(
        Guid fileId,
        ProjectPermission permission,
        CancellationToken cancellationToken)
    {
        var file = await context.AudioFiles
            .Where(f => f.Id == fileId)
            .Select(f => new { f.ProjectId, f.OwnerId })
            .SingleOrNotFoundAsync("File", fileId, cancellationToken);

        if (file.ProjectId is { } projectId)
        {
            await EnsureProjectAsync(projectId, permission, cancellationToken);
            return;
        }

        // A file without a project belongs to whoever uploaded it.
        var isUploader = file.OwnerId == user.UserId;
        Ensure(new Relation(isUploader, isUploader), permission);
    }

    private void Ensure(Relation relation, ProjectPermission permission)
    {
        var allowed = permission switch
        {
            ProjectPermission.View => relation.IsMember || relation.IsOwner || user.IsAdmin,
            ProjectPermission.Contribute => relation.IsMember || relation.IsOwner,
            ProjectPermission.Manage => relation.IsOwner,
            _ => false
        };

        if (!allowed) throw new ForbiddenException();
    }

    private sealed record Relation(bool IsOwner, bool IsMember);
}
