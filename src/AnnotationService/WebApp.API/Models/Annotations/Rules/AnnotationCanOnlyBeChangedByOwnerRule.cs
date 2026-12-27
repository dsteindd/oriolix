using WebApp.API.Contracts;

namespace WebApp.API.Models.AudioFiles.Rules;

public class AnnotationCanOnlyBeChangedByOwnerRule(Guid? annotatorId, Guid userId) : IBusinessRule
{
    public bool IsBroken => annotatorId != userId;

    public string Message => "Annotations can only be changed by their creator";
}
