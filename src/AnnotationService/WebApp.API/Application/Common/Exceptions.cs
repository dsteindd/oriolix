namespace WebApp.API.Application;

/// <summary>The request is well-formed but cannot be executed. Reported as 400.</summary>
public class InvalidCommandException(params string[] errors) : Exception(string.Join("; ", errors))
{
    public IReadOnlyList<string> Errors { get; } = errors;
}

/// <summary>The addressed resource does not exist. Reported as 404.</summary>
public class NotFoundException(string resource, Guid id) : Exception($"{resource} with id {id} not found");

/// <summary>The current user lacks the permission for the request. Reported as 403.</summary>
public class ForbiddenException(string message = "You are not allowed to perform this action") : Exception(message);

/// <summary>A service the request depends on cannot be reached. Reported as 503.</summary>
public class ServiceUnavailableException(string message, Exception? inner = null) : Exception(message, inner);
