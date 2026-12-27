namespace WebApp.API.Application.Files;

public interface IVirusScanner
{
    Task<ScanResult> ScanFile(Stream fileStream, CancellationToken cancellationToken);
}

public sealed record ScanResult(bool Ok, string? Message)
{
    public static readonly ScanResult Clean = new(true, null);

    public static ScanResult Rejected(string message) => new(false, message);
}
