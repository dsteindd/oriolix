using nClam;
using WebApp.API.Application.Files;

namespace WebApp.API.Infrastructure.VirusScanner;

public class ClamAVVirusScanner(IClamClient client, ILogger<ClamAVVirusScanner> logger) : IVirusScanner
{
    public async Task<ScanResult> ScanFile(Stream fileStream, CancellationToken cancellationToken)
    {
        try
        {
            var result = await client.SendAndScanFileAsync(fileStream, cancellationToken);

            switch (result.Result)
            {
                case ClamScanResults.Clean:
                    return ScanResult.Clean;
                case ClamScanResults.VirusDetected:
                    return ScanResult.Rejected(
                        $"Virus Found! Virus name: {result.InfectedFiles?.FirstOrDefault()?.VirusName}");
                default:
                    logger.LogError("Virus scan failed: {Result}", result.RawResult);
                    return ScanResult.Rejected("An error occurred scanning the file!");
            }
        }
        catch (MaxStreamSizeExceededException)
        {
            return ScanResult.Rejected("The file is too large to be scanned for viruses");
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Virus scanner is not available");
            return ScanResult.Rejected("Unable to process file, please try later!");
        }
    }
}
