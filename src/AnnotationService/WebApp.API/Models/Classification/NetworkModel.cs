using WebApp.API.Common;
using WebApp.API.Models.Classification.Rules;

namespace WebApp.API.Models.Classification;

public class NetworkModel : BaseEntity
{
    private NetworkModel()
    {
        // Only EF
    }

    private NetworkModel(
        ModelFormat format,
        string name,
        string description,
        int frameDuration,
        int frameOverlap,
        IEnumerable<string> labels,
        bool isPublic,
        Guid? creatorId)
    {
        Format = format;
        Name = name;
        Description = description;
        FrameDuration = frameDuration;
        FrameOverlap = frameOverlap;
        Labels = labels.Select((label, index) => NetworkModelLabel.New(Id, index, label)).ToList();
        IsPublic = isPublic;
        CreatorId = creatorId;
    }

    public string Name { get; private set; } = null!;
    public ModelFormat Format { get; private set; }
    public string Description { get; private set; } = null!;
    public int FrameDuration { get; private set; }
    public int FrameOverlap { get; private set; }
    public bool IsPublic { get; private set; }
    public Guid? CreatorId { get; }

    /// <summary>The label at an index names the output neuron with that index.</summary>
    public List<NetworkModelLabel> Labels { get; } = [];

    public static NetworkModel New(
        ModelFormat format,
        string name,
        string description,
        int frameDuration,
        int frameOverlap,
        IEnumerable<string> labels,
        bool isPublic,
        Guid? creatorId)
    {
        return new NetworkModel(
            format, name, description, frameDuration, frameOverlap, labels, isPublic, creatorId);
    }

    public void Edit(string name, string description, bool isPublic)
    {
        Name = name;
        Description = description;
        IsPublic = isPublic;
    }

    public void EnsureCanBeDeletedBy(Guid userId)
    {
        CheckRule(new ModelCanOnlyBeDeletedByOwnerRule(CreatorId, userId));
    }
}

public enum ModelFormat
{
    H5,
    Pb
}
