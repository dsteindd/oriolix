using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Configuration;
using WebApp.API.Infrastructure.Health;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/status")]
public class StatusController(HealthMonitor monitor) : ControllerBase
{
    [HttpGet]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public HealthSnapshot GetStatus()
    {
        return monitor.Latest ?? throw new ServiceUnavailableException("The services have not been checked yet");
    }
}
