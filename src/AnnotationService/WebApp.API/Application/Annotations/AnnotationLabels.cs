using WebApp.API.Models.Annotations;

namespace WebApp.API.Application.Annotations;

public static class AnnotationLabels
{
    /// <summary>An annotation keeps a copy of the names, because label sets can be deleted.</summary>
    public static async Task<AnnotationLabel> CopyLabelAsync(
        this ApplicationDbContext context,
        Guid labelId,
        CancellationToken cancellationToken)
    {
        var label = await context.Labels
            .Where(l => l.Id == labelId)
            .Select(l => new { l.Name, l.AltName })
            .SingleOrNotFoundAsync("Label", labelId, cancellationToken);

        return AnnotationLabel.New(label.Name, label.AltName);
    }
}
