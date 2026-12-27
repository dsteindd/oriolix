namespace WebApp.API.Controllers.Models;

public class AudioFileUploadModel
{
    public required IFormFile File { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime? StartedOn { get; set; }
}
