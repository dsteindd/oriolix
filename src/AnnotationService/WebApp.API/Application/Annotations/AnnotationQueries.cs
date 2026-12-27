using WebApp.API.Models.Annotations;

namespace WebApp.API.Application.Annotations;

public static class AnnotationQueries
{
    /// <summary>Projects annotations together with their annotator's name, without a lookup per annotation.</summary>
    public static IQueryable<AnnotationDto> SelectAnnotationDtos(
        this IQueryable<Annotation> annotations,
        ApplicationDbContext context,
        Guid userId)
    {
        return annotations.Select(a => new AnnotationDto
        {
            Id = a.Id,
            AnnotatorId = a.AnnotatorId,
            AnnotatorFullName = context.Users
                .Where(u => u.Id == a.AnnotatorId)
                .Select(u => u.FirstName + " " + u.LastName)
                .FirstOrDefault(),
            FileId = a.FileId,
            Points = a.Points
                .OrderBy(p => p.Index)
                .Select(p => new PolygonPointDto(p.Time, p.Frequency))
                .ToList(),
            CreatedAt = a.CreatedAt,
            PrimaryLabel = new AnnotationLabelDTO(a.Primary.Name, a.Primary.AltName),
            SecondaryLabel = a.Secondary == null
                ? null
                : new AnnotationLabelDTO(a.Secondary.Name, a.Secondary.AltName),
            Confidence = a.Confidence,
            IsOwned = a.AnnotatorId == userId
        });
    }
}
