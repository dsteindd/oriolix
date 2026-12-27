using WebApp.API.Application.Annotations;

namespace WebApp.API.Controllers.Models;

/// <summary>Everything that is left out stays as it is.</summary>
public class EditAnnotationModel
{
    public List<PolygonPointDto>? Points { get; set; }
    public Guid? PrimaryLabelId { get; set; }
    public Guid? SecondaryLabelId { get; set; }
    public bool RemoveSecondaryLabel { get; set; }
    public int? Confidence { get; set; }
}
