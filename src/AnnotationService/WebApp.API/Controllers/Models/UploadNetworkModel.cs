namespace WebApp.API.Controllers.Models;

public class UploadNetworkModel
{
    public required IFormFile NetworkFile { get; set; }
    public required IFormFile LabelFile { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public bool IsPublic { get; set; }
    public int FrameDuration { get; set; } = 2;
    public int FrameOverlap { get; set; } = 1;
}
