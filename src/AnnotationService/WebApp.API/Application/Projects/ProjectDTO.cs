using System.Linq.Expressions;
using WebApp.API.Models.Projects;

namespace WebApp.API.Application.Projects;

public class ProjectDTO
{
    public Guid Id { get; init; }
    public Guid OwnerId { get; init; }
    public required string OwnerName { get; init; }
    public required string Name { get; init; }
    public string? Description { get; init; }
    public Guid? PrimaryLabelSetId { get; init; }
    public Guid? SecondaryLabelSetId { get; init; }
    public bool IsOwner { get; init; }

    public static Expression<Func<Project, ProjectDTO>> Projection(Guid userId)
    {
        return p => new ProjectDTO
        {
            Id = p.Id,
            OwnerId = p.OwnerId,
            OwnerName = p.OwnerName,
            Name = p.Name,
            Description = p.Description,
            PrimaryLabelSetId = p.PrimaryLabelSetId,
            SecondaryLabelSetId = p.SecondaryLabelSetId,
            IsOwner = p.OwnerId == userId
        };
    }
}
