using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Contracts;

namespace WebApp.API.Infrastructure.Web;

/// <summary>Turns the application's own exceptions into problem details. Everything else stays a plain 500.</summary>
public class ApiExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problem = ToProblem(exception);
        if (problem == null) return false;

        httpContext.Response.StatusCode = problem.Status!.Value;
        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = problem,
            Exception = exception
        });
    }

    private static ProblemDetails? ToProblem(Exception exception)
    {
        return exception switch
        {
            InvalidCommandException ex => new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Command validation error",
                Detail = ex.Message,
                Extensions = { ["errors"] = ex.Errors }
            },
            ForbiddenException ex => Problem(StatusCodes.Status403Forbidden, "Forbidden", ex),
            NotFoundException ex => Problem(StatusCodes.Status404NotFound, "Not found", ex),
            BusinessRuleValidationException ex => Problem(StatusCodes.Status409Conflict, "Business rule broken", ex),
            ServiceUnavailableException ex =>
                Problem(StatusCodes.Status503ServiceUnavailable, "Service unavailable", ex),
            _ => null
        };
    }

    private static ProblemDetails Problem(int status, string title, Exception exception)
    {
        return new ProblemDetails { Status = status, Title = title, Detail = exception.Message };
    }
}
