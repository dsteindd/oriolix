namespace WebApp.API.Models.AudioFiles;

public enum AudioFileFormat
{
    Wav,
    Mp3,
    Flac
}

public static class AudioFileFormatExtensions
{
    public static AudioFileFormat? FromFileName(string fileName)
    {
        return Path.GetExtension(fileName).ToLowerInvariant() switch
        {
            ".wav" => AudioFileFormat.Wav,
            ".mp3" => AudioFileFormat.Mp3,
            ".flac" => AudioFileFormat.Flac,
            _ => null
        };
    }

    public static string ToExtension(this AudioFileFormat format) => "." + format.ToString().ToLowerInvariant();

    public static string ToContentType(this AudioFileFormat format)
    {
        return format switch
        {
            AudioFileFormat.Wav => "audio/wav",
            AudioFileFormat.Mp3 => "audio/mpeg",
            AudioFileFormat.Flac => "audio/flac",
            _ => "application/octet-stream"
        };
    }
}
