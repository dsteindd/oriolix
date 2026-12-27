using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.Annotations;
using WebApp.API.Application.Users;
using WebApp.API.Configuration;
using WebApp.API.Controllers.Models;
using WebApp.API.Implementations.Paging;
using WebApp.API.Infrastructure.Search;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize]
[Route("api/files/{fileId:guid}/annotations")]
public class AnnotationController(IMediator mediator) : ControllerBase
{
    private const int DefaultConfidence = 5;

    [HttpGet("/api/projects/{projectId:guid}/files/{fileId:guid}/annotations")]
    public Task<List<AnnotationDto>> GetAnnotations(Guid fileId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetFileAnnotationsQuery(fileId), cancellationToken);
    }

    [HttpGet("{annotationId:guid}")]
    [Authorize(Roles = Roles.Admin)]
    public Task<AnnotationDto> GetAnnotationById(Guid fileId, Guid annotationId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetAnnotationQuery(annotationId, fileId), cancellationToken);
    }

    [HttpGet("download")]
    [HttpGet("/api/projects/{projectId:guid}/files/{fileId:guid}/annotations/download")]
    [ProducesResponseType<FileStreamResult>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DownloadAnnotations(Guid fileId, CancellationToken cancellationToken)
    {
        return this.FileOrNoContent(
            await mediator.Send(new DownloadAnnotationsOfFileQuery(fileId), cancellationToken));
    }

    [HttpPost]
    [ProducesResponseType<IdResult>(StatusCodes.Status201Created)]
    public async Task<ObjectResult> CreateAnnotation(
        Guid fileId,
        [FromBody] AnnotationModel model,
        CancellationToken cancellationToken)
    {
        var id = await mediator.Send(new CreateAnnotationCommand(
            fileId,
            model.Points,
            model.PrimaryLabelId,
            model.SecondaryLabelId,
            model.Confidence ?? DefaultConfidence
        ), cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new IdResult(id));
    }

    [HttpPatch("{annotationId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> EditAnnotation(
        Guid fileId,
        Guid annotationId,
        [FromBody] EditAnnotationModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new EditAnnotationCommand(
            fileId,
            annotationId,
            model.Points,
            model.PrimaryLabelId,
            model.SecondaryLabelId,
            model.RemoveSecondaryLabel,
            model.Confidence
        ), cancellationToken);
        return NoContent();
    }

    [HttpPatch("{annotationId:guid}/confidence")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> ChangeAnnotationConfidence(
        Guid fileId,
        Guid annotationId,
        [FromBody] ChangeAnnotationModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(
            new ChangeAnnotationConfidenceCommand(fileId, annotationId, model.Confidence),
            cancellationToken);
        return NoContent();
    }

    [HttpDelete("{annotationId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> DeleteAnnotation(
        Guid fileId,
        Guid annotationId,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteAnnotationCommand(annotationId, fileId), cancellationToken);
        return NoContent();
    }

    [HttpGet("-/annotators")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<List<UserDto>>> GetAnnotators(
        Guid fileId,
        [FromQuery] SearchParameters searchParameters,
        [FromQuery] PageParameters pageParameters,
        CancellationToken cancellationToken)
    {
        return await mediator.Send(
            new GetFileAnnotatorsQuery(fileId, searchParameters, pageParameters),
            cancellationToken);
    }
}
