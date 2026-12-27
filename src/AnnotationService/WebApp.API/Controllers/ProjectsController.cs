using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.Annotations;
using WebApp.API.Application.Projects;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize]
[Route("api/projects")]
public class ProjectsController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public Task<List<ProjectDTO>> GetProjects(CancellationToken cancellationToken)
    {
        return mediator.Send(new GetProjectsQuery(), cancellationToken);
    }

    [HttpGet("{projectId:guid}")]
    public Task<ProjectDTO> GetProject(Guid projectId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetProjectDetailsQuery(projectId), cancellationToken);
    }

    [HttpPost]
    [ProducesResponseType<IdResult>(StatusCodes.Status201Created)]
    public async Task<CreatedAtActionResult> CreateProject(
        [FromBody] ProjectModel model,
        CancellationToken cancellationToken)
    {
        var projectId = await mediator.Send(new CreateProjectCommand(
            model.Name,
            model.Description,
            model.PrimaryLabelSetId,
            model.SecondaryLabelSetId
        ), cancellationToken);
        return CreatedAtAction(nameof(GetProject), new { projectId }, new IdResult(projectId));
    }

    [HttpPut("{projectId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> EditProject(
        Guid projectId,
        [FromBody] ProjectModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new EditProjectCommand(
            projectId,
            model.Name,
            model.Description,
            model.PrimaryLabelSetId,
            model.SecondaryLabelSetId
        ), cancellationToken);
        return NoContent();
    }

    [HttpDelete("{projectId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> DeleteProject(Guid projectId, CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteProjectCommand(projectId), cancellationToken);
        return NoContent();
    }

    [HttpGet("{projectId:guid}/shares")]
    public Task<List<ProjectShareDetailsDTO>> GetShares(Guid projectId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetProjectShareDetailsQuery(projectId), cancellationToken);
    }

    [HttpPatch("{projectId:guid}/share")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> ShareProject(
        Guid projectId,
        [FromBody] ShareProjectModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new ShareProjectCommand(projectId, model.Mail), cancellationToken);
        return NoContent();
    }

    [HttpPatch("{projectId:guid}/unshare")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> UnshareProject(
        Guid projectId,
        [FromBody] UnshareProjectModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new UnshareProjectCommand(projectId, model.UserId), cancellationToken);
        return NoContent();
    }

    [HttpGet("{projectId:guid}/annotations/download")]
    [ProducesResponseType<FileStreamResult>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DownloadAnnotations(Guid projectId, CancellationToken cancellationToken)
    {
        return this.FileOrNoContent(
            await mediator.Send(new DownloadAnnotationsOfProjectQuery(projectId), cancellationToken));
    }
}
