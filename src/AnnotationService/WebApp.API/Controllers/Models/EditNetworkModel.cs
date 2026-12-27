namespace WebApp.API.Controllers.Models;

public class EditNetworkModel
{
    public required string Name { get; set; }
    public required string Description { get; set; }
    public bool IsPublic { get; set; }
}
