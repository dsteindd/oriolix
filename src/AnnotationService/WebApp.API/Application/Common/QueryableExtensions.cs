namespace WebApp.API.Application.Common;

public static class QueryableExtensions
{
    /// <summary>Returns the single match or throws a <see cref="NotFoundException" /> naming the resource.</summary>
    public static async Task<T> SingleOrNotFoundAsync<T>(
        this IQueryable<T> query,
        string resource,
        Guid id,
        CancellationToken cancellationToken) where T : class
    {
        return await query.SingleOrDefaultAsync(cancellationToken) ?? throw new NotFoundException(resource, id);
    }
}
