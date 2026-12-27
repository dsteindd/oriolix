using WebApp.API.Common;
using WebApp.API.Models.AudioFiles.Rules;

namespace WebApp.API.Models.Annotations;

public class Annotation : BaseEntity
{
    private Annotation()
    {
        // Only EF
    }

    private Annotation(
        Guid annotatorId,
        Guid fileId,
        AnnotationLabel primaryLabel,
        AnnotationLabel? secondaryLabel,
        IEnumerable<(double Time, double Frequency)> points,
        int confidence)
    {
        CheckRule(new AnnotationConfidenceMustBeBetweenOneAndFiveRule(confidence));

        FileId = fileId;
        AnnotatorId = annotatorId;
        Primary = primaryLabel;
        Secondary = secondaryLabel;
        Confidence = confidence;
        CreatedAt = DateTime.UtcNow;
        SetPoints(points);
    }

    public Guid? AnnotatorId { get; }
    public Guid FileId { get; }
    public AnnotationLabel Primary { get; private set; } = null!;
    public AnnotationLabel? Secondary { get; private set; }
    public int Confidence { get; private set; }
    public DateTime CreatedAt { get; }
    public List<PolygonPoint> Points { get; } = [];

    public static Annotation OfFile(
        Guid annotatorId,
        Guid fileId,
        AnnotationLabel primaryLabel,
        AnnotationLabel? secondaryLabel,
        IEnumerable<(double Time, double Frequency)> points,
        int confidence)
    {
        return new Annotation(annotatorId, fileId, primaryLabel, secondaryLabel, points, confidence);
    }

    public void ChangeConfidence(int newConfidence, Guid userId)
    {
        CheckRule(new AnnotationConfidenceMustBeBetweenOneAndFiveRule(newConfidence));
        CheckRule(new AnnotationConfidenceCanOnlyBeChangedByOwnerRule(AnnotatorId, userId));
        Confidence = newConfidence;
    }

    public void EnsureCanBeChangedBy(Guid userId)
    {
        CheckRule(new AnnotationCanOnlyBeChangedByOwnerRule(AnnotatorId, userId));
    }

    public void SetPoints(IEnumerable<(double Time, double Frequency)> points)
    {
        Points.Clear();
        Points.AddRange(points.Select((p, index) => new PolygonPoint(Id, p.Time, p.Frequency, index)));
    }

    public void SetPrimaryLabel(AnnotationLabel label) => Primary = label;

    public void SetSecondaryLabel(AnnotationLabel? label) => Secondary = label;

    public void EnsureCanBeDeletedBy(Guid userId)
    {
        CheckRule(new AnnotationCanOnlyBeDeletedByOwnerRule(userId, AnnotatorId));
    }
}
