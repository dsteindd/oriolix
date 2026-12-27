using WebApp.API.Contracts;

namespace WebApp.API.Models.AudioFiles.Rules;

public class AudioFileFormatMustBeSupportedRule(AudioFileFormat? format) : IBusinessRule
{
    public bool IsBroken => format == null;
    public string Message => $"Audio files must be one of {string.Join(", ", Enum.GetNames<AudioFileFormat>())}";
}
