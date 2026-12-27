namespace WebApp.API.UserContext;

/// <summary>The user of the current request.</summary>
public interface IUserContextAccessor
{
    Guid UserId { get; }
    bool IsAdmin { get; }
}
