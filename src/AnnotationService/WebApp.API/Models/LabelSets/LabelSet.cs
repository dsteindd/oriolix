using WebApp.API.Common;
using WebApp.API.Models.LabelSets.Rules;

namespace WebApp.API.Models.LabelSets;

public class LabelSet : BaseEntity
{
    public string Name { get; } = null!;
    public string Description { get; } = null!;
    public bool IsPublic { get; }
    public Guid? CreatorId { get; }
    public ApplicationUser? Creator { get; }

    public List<Label> Labels { get; } = [];

    private LabelSet()
    {
        // Only EF
    }

    private LabelSet(
        string name,
        string description,
        bool isPublic,
        Guid? creatorId = null
    )
    {
        Name = name;
        Description = description;
        IsPublic = isPublic;
        CreatorId = creatorId;
    }

    public static LabelSet New(
        string name,
        string description,
        bool isPublic,
        Guid? creatorId = null
    )
    {
        return new LabelSet(name, description, isPublic, creatorId);
    }

    public Label AddLabel(string name, string? altName)
    {
        var label = Label.New(this.Id, name, altName);
        Labels.Add(label);
        return label;
    }

    public void Delete(Guid deletorId)
    {
        this.CheckRule(new LabelSetCanOnlyBeDeletedByOwner(deletorId, CreatorId));
        this.CheckRule(new LabelSetCanOnlyBeDeletedWhenNonPublicRule(IsPublic));
    }
}