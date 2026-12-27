using WebApp.API.Contracts;

namespace WebApp.API.Infrastructure.Search;

public static class SearchFactory
{
    public static ISearch GetSearch(SearchType searchType)
    {
        return searchType switch
        {
            SearchType.Contains => new ContainsSearch(),
            SearchType.Fuzzy => new FuzzySearch(),
            _ => throw new ArgumentOutOfRangeException(nameof(searchType))
        };
    }
}
