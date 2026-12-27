namespace WebApp.API.Infrastructure.VirusScanner;

public class ClamAVConfiguration
{
    public string Server { get; set; } = "localhost";
    public int Port { get; set; } = 3310;

    /// <summary>Larger uploads are rejected. Must not exceed the StreamMaxLength of clamd.</summary>
    public int MaxStreamSizeMegabytes { get; set; } = 1024;
}
