using System.Linq.Expressions;
using WebApp.API.Models.Classification;

namespace WebApp.API.Application.Classification;

public record ClassificationDto(Guid Id, double FromTime, double ToTime, string Label, double Confidence);

public class ClassificationReportDto
{
    public Guid Id { get; init; }
    public Guid ClassifierId { get; init; }
    public Guid FileId { get; init; }
    public ClassificationStatus Status { get; init; }
    public required List<ClassificationDto> Classifications { get; init; }

    public static ClassificationReportDto From(ClassificationReport report)
    {
        return new ClassificationReportDto
        {
            Id = report.Id,
            ClassifierId = report.ClassifierId,
            FileId = report.FileId,
            Status = report.Status,
            Classifications = report.Classifications
                .OrderBy(c => c.FromTime)
                .Select(c => new ClassificationDto(c.Id, c.FromTime, c.ToTime, c.Label, c.Confidence))
                .ToList()
        };
    }
}

public class NetworkModelDto
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Description { get; init; }
    public bool IsPublic { get; init; }
    public Guid? CreatorId { get; init; }
    public int NumberOfLabels { get; init; }
    public bool IsOwner { get; init; }

    public static Expression<Func<NetworkModel, NetworkModelDto>> Projection(Guid userId)
    {
        return nm => new NetworkModelDto
        {
            Id = nm.Id,
            Name = nm.Name,
            Description = nm.Description,
            IsPublic = nm.IsPublic,
            CreatorId = nm.CreatorId,
            NumberOfLabels = nm.Labels.Count,
            IsOwner = nm.CreatorId == userId
        };
    }
}
