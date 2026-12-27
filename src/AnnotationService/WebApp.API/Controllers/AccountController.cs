using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Configuration;
using WebApp.API.Models;

namespace WebApp.API.Controllers;

/// <param name="User">Null when nobody is signed in.</param>
/// <param name="AntiforgeryToken">To be sent with every write. It is bound to the user, so it changes on login.</param>
public record SessionDto(SessionUserDto? User, string AntiforgeryToken);

public record SessionUserDto(Guid Id, string Name, bool IsAdmin);

/// <summary>What the SPA needs to know about the login. Signing in happens on the Identity pages.</summary>
[ApiController]
[Route("api/account")]
public class AccountController(IAntiforgery antiforgery, SignInManager<ApplicationUser> signInManager) : ControllerBase
{
    [HttpGet("session")]
    [AllowAnonymous]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public SessionDto GetSession()
    {
        var token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken!;

        var user = User.Identity is { IsAuthenticated: true }
            ? new SessionUserDto(
                Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!),
                User.Identity.Name ?? "",
                User.IsInRole(Roles.Admin))
            : null;

        return new SessionDto(user, token);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<NoContentResult> Logout()
    {
        await signInManager.SignOutAsync();
        return NoContent();
    }
}
