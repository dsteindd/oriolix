using WebApp.API.Models.Classification;

namespace WebApp.API.Application.Classification;

public static class NetworkModelQueries
{
    /// <summary>Public networks and the user's own ones.</summary>
    public static IQueryable<NetworkModel> VisibleTo(this IQueryable<NetworkModel> networkModels, Guid userId)
    {
        return networkModels.Where(nm => nm.IsPublic || nm.CreatorId == userId);
    }
}
