using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.Classification;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class ClassificationController(IMediator mediator) : ControllerBase
{
    [HttpPost("classify-file")]
    public Task<ClassificationReportDto> ClassifyFile(
        [FromBody] FileClassificationModel model,
        CancellationToken cancellationToken)
    {
        return mediator.Send(new ClassifyFileCommand(model.FileId, model.NetworkModelId), cancellationToken);
    }

    [HttpGet("classifications/{reportId:guid}")]
    public Task<ClassificationReportDto> GetClassificationReport(Guid reportId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetClassificationReportQuery(reportId), cancellationToken);
    }

    [HttpGet("classifiers")]
    public Task<List<NetworkModelDto>> GetNetworkModels(CancellationToken cancellationToken)
    {
        return mediator.Send(new GetNetworkModelsQuery(), cancellationToken);
    }

    [HttpGet("classifiers/{modelId:guid}")]
    public Task<NetworkModelDto> GetNetworkModel(Guid modelId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetNetworkModelQuery(modelId), cancellationToken);
    }

    [HttpPost("classifiers")]
    [DisableRequestSizeLimit]
    [ProducesResponseType<IdResult>(StatusCodes.Status201Created)]
    public async Task<CreatedAtActionResult> UploadModel(
        [FromForm] UploadNetworkModel model,
        CancellationToken cancellationToken)
    {
        var id = await mediator.Send(new UploadModelCommand(
            model.Name,
            model.Description,
            model.IsPublic,
            model.NetworkFile,
            model.LabelFile,
            model.FrameDuration,
            model.FrameOverlap
        ), cancellationToken);
        return CreatedAtAction(nameof(GetNetworkModel), new { modelId = id }, new IdResult(id));
    }

    [HttpPut("classifiers/{modelId:guid}/edit")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> EditModel(
        Guid modelId,
        [FromBody] EditNetworkModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(
            new EditNetworkModelCommand(modelId, model.Name, model.Description, model.IsPublic),
            cancellationToken);
        return NoContent();
    }

    [HttpDelete("classifiers/{modelId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> DeleteNetworkModel(Guid modelId, CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteNetworkModelCommand(modelId), cancellationToken);
        return NoContent();
    }
}
