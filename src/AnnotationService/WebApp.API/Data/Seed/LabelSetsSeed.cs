using System.Globalization;
using CsvHelper;
using CsvHelper.Configuration;
using WebApp.API.CsvModels;

namespace WebApp.API.Data.Seed;

public record LabelSetData(string Name, string Description, IReadOnlyList<LabelData> Labels);

public record LabelData(string Name, string AltName);

public static class LabelSetsSeed
{
    private const string SpeciesPath = "assets/species.csv";

    public static LabelSetData SoundTypes { get; } = new(
        "Bird Sound Types",
        "Just a collection of sound types, e.g. call or song",
        [new LabelData("Song", "Gesang"), new LabelData("Call", "Ruf")]);

    public static LabelSetData ReadBirds(string contentRootPath)
    {
        using var reader = new StreamReader(Path.Combine(contentRootPath, SpeciesPath));
        using var csv = new CsvReader(reader, new CsvConfiguration(CultureInfo.InvariantCulture)
        {
            PrepareHeaderForMatch = args => args.Header.ToLowerInvariant()
        });

        return new LabelSetData(
            "Bird Species with german translation",
            "281 Bird Species Labels",
            csv.GetRecords<CsvBirdModel>()
                .Select(bird => new LabelData($"{bird.Family} {bird.Species}", bird.CommonName))
                .ToList());
    }
}
