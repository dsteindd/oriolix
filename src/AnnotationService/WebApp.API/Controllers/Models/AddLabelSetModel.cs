namespace WebApp.API.Controllers.Models;

public class AddLabelSetModel
{
    public required string Name { get; set; }
    public required string Description { get; set; }
    public bool IsPublic { get; set; }
    public required List<string> LabelNames { get; set; }

    /// <summary>Matched to the names by position. May be shorter.</summary>
    public List<string>? LabelAltNames { get; set; }
}
