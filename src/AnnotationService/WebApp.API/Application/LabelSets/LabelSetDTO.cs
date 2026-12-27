using System.Linq.Expressions;
using WebApp.API.Models.LabelSets;

namespace WebApp.API.Application.LabelSets;

public record LabelDTO(Guid Id, string Name, string? AltName);

public record ProjectLabelsDTO(List<LabelDTO> Primary, List<LabelDTO> Secondary);

/// <summary>What lists show of a label set. The labels themselves are part of the details only.</summary>
public class LabelSetSummaryDTO
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Description { get; init; }
    public bool IsPublic { get; init; }
    public bool IsOwner { get; init; }
    public Guid? CreatorId { get; init; }
    public int NumberOfLabels { get; init; }

    public static Expression<Func<LabelSet, LabelSetSummaryDTO>> Projection(Guid userId)
    {
        return ls => new LabelSetSummaryDTO
        {
            Id = ls.Id,
            Name = ls.Name,
            Description = ls.Description,
            IsPublic = ls.IsPublic,
            IsOwner = ls.CreatorId == userId,
            CreatorId = ls.CreatorId,
            NumberOfLabels = ls.Labels.Count
        };
    }
}

public class LabelSetDTO : LabelSetSummaryDTO
{
    public required List<LabelDTO> Labels { get; init; }
}
