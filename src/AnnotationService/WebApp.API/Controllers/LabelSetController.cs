using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.LabelSets;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class LabelSetController(IMediator mediator) : ControllerBase
{
    [HttpGet("label-sets")]
    public Task<List<LabelSetSummaryDTO>> GetLabelSets(CancellationToken cancellationToken)
    {
        return mediator.Send(new GetLabelSetsQuery(), cancellationToken);
    }

    [HttpGet("label-sets/{labelSetId:guid}")]
    public Task<LabelSetDTO> GetLabelSet(Guid labelSetId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetLabelSetDetailsQuery(labelSetId), cancellationToken);
    }

    [HttpGet("projects/{projectId:guid}/labels")]
    public Task<ProjectLabelsDTO> GetLabelsOfProject(Guid projectId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetProjectLabelsQuery(projectId), cancellationToken);
    }

    [HttpPost("label-sets")]
    [ProducesResponseType<IdResult>(StatusCodes.Status201Created)]
    public async Task<CreatedAtActionResult> CreateLabelSet(
        [FromBody] AddLabelSetModel model,
        CancellationToken cancellationToken)
    {
        var id = await mediator.Send(new CreateLabelSetCommand(
            model.Name,
            model.Description,
            model.IsPublic,
            model.LabelNames,
            model.LabelAltNames
        ), cancellationToken);
        return CreatedAtAction(nameof(GetLabelSet), new { labelSetId = id }, new IdResult(id));
    }

    [HttpDelete("label-sets/{labelSetId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> DeleteLabelSet(Guid labelSetId, CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteLabelSetCommand(labelSetId), cancellationToken);
        return NoContent();
    }
}
