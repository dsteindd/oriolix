using WebApp.API.Common;
using WebApp.API.Models.AudioFiles;
using WebApp.API.Models.LabelSets;
using WebApp.API.Models.Projects.Rules;

namespace WebApp.API.Models.Projects;

public class Project : BaseEntity
{
    private Project()
    {
        // Only EF
    }

    private Project(Guid ownerId, string ownerName, string name, string? description)
    {
        OwnerId = ownerId;
        OwnerName = ownerName;
        Name = name;
        Description = description;
        Members.Add(ProjectMember.CreateNew(Id, ownerId, ownerName, ProjectRole.Owner));
    }

    public Guid OwnerId { get; }
    public string OwnerName { get; } = null!;
    public string Name { get; private set; } = null!;
    public List<ProjectMember> Members { get; } = [];
    public string? Description { get; private set; }
    public List<AudioFile> Files { get; } = [];

    public Guid? PrimaryLabelSetId { get; private set; }
    public LabelSet? PrimaryLabelSet { get; }
    public Guid? SecondaryLabelSetId { get; private set; }
    public LabelSet? SecondaryLabelSet { get; }

    private IEnumerable<Guid> MemberIds => Members.Select(m => m.UserId);

    public static Project New(Guid ownerId, string ownerName, string name, string? description)
    {
        return new Project(ownerId, ownerName, name, description);
    }

    public void SetLabelSets(Guid? primaryLabelSetId, Guid? secondaryLabelSetId)
    {
        PrimaryLabelSetId = primaryLabelSetId;
        SecondaryLabelSetId = secondaryLabelSetId;
    }

    public void EditProject(
        Guid editorId,
        string name,
        string? description,
        Guid? primaryLabelSetId,
        Guid? secondaryLabelSetId)
    {
        CheckRule(new ProjectCanOnlyBeEditedByOwnerRule(OwnerId, editorId));

        Name = name;
        Description = description;
        SetLabelSets(primaryLabelSetId, secondaryLabelSetId);
    }

    public void AddMember(Guid sharerId, Guid userId, string userName)
    {
        CheckRule(new ProjectCanOnlyBeSharedByOwnerRule(OwnerId, sharerId));
        CheckRule(new ProjectCanOnlyBeSharedOnceRule(userId, MemberIds));

        Members.Add(ProjectMember.CreateNew(Id, userId, userName, ProjectRole.Member));
    }

    public void Unshare(Guid userId)
    {
        CheckRule(new ProjectCanOnlyBeUnsharedWithSharedUserRule(userId, MemberIds));
        CheckRule(new ProjectMustHaveOneOwnerRule(Members.Where(m => m.UserId != userId)));

        Members.RemoveAll(m => m.UserId == userId);
    }

    public void EnsureCanBeDeletedBy(Guid userId)
    {
        CheckRule(new ProjectCanOnlyBeDeletedByOwnerRule(OwnerId, userId));
    }
}
