namespace WebApp.API.Application.Annotations;

public record PolygonPointDto(double Time, double Frequency);

public record AnnotationLabelDTO(string Name, string? AltName);

public class AnnotationDto
{
    public Guid Id { get; init; }
    public Guid? AnnotatorId { get; init; }
    public string? AnnotatorFullName { get; init; }
    public Guid FileId { get; init; }
    public required List<PolygonPointDto> Points { get; init; }
    public DateTime CreatedAt { get; init; }
    public required AnnotationLabelDTO PrimaryLabel { get; init; }
    public AnnotationLabelDTO? SecondaryLabel { get; init; }
    public int Confidence { get; init; }
    public bool IsOwned { get; init; }
}
