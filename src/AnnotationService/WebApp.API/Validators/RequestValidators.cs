using FluentValidation;
using WebApp.API.Controllers.Models;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Validators;

public class AudioFileUploadModelValidator : AbstractValidator<AudioFileUploadModel>
{
    // Browsers do not agree on the types of wav and flac.
    private static readonly string[] AllowedContentTypes =
    [
        "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave",
        "audio/mp3", "audio/mpeg",
        "audio/flac", "audio/x-flac"
    ];

    public AudioFileUploadModelValidator()
    {
        RuleFor(m => m.File.ContentType)
            .Must(type => AllowedContentTypes.Contains(type, StringComparer.OrdinalIgnoreCase))
            .WithMessage($"Only files with content type {string.Join(", ", AllowedContentTypes)} supported");
        RuleFor(m => m.File.FileName)
            .Must(name => AudioFileFormatExtensions.FromFileName(name) != null)
            .WithMessage("Only .wav, .mp3 and .flac files supported");
        RuleFor(m => m.Latitude).InclusiveBetween(-90, 90)
            .WithMessage("Latitude must be in [-90, 90]");
        RuleFor(m => m.Longitude).InclusiveBetween(-180, 180)
            .WithMessage("Longitude must be in [-180, 180]");
    }
}

public class AddLabelSetModelValidator : AbstractValidator<AddLabelSetModel>
{
    public AddLabelSetModelValidator()
    {
        RuleFor(m => m.Name).NotEmpty();
        RuleFor(m => m.LabelNames).NotEmpty().WithMessage("A label set needs at least one label");
        RuleForEach(m => m.LabelNames).NotEmpty().WithMessage("Labels must have a name");
    }
}

public class AnnotationModelValidator : AbstractValidator<AnnotationModel>
{
    public AnnotationModelValidator()
    {
        RuleFor(m => m.Points).NotEmpty().WithMessage("An annotation needs points");
    }
}

public class EditAnnotationModelValidator : AbstractValidator<EditAnnotationModel>
{
    public EditAnnotationModelValidator()
    {
        RuleFor(m => m.Points).NotEmpty().When(m => m.Points != null).WithMessage("An annotation needs points");
    }
}

public class ProjectModelValidator : AbstractValidator<ProjectModel>
{
    public ProjectModelValidator()
    {
        RuleFor(m => m.Name).NotEmpty();
    }
}
