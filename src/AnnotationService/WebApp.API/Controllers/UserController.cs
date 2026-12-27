using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.Users;
using WebApp.API.Configuration;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/users")]
public class UserController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public Task<List<UserDto>> GetUsers(CancellationToken cancellationToken)
    {
        return mediator.Send(new GetUsersQuery(), cancellationToken);
    }

    [HttpGet("{id:guid}")]
    public Task<UserDto> GetUser(Guid id, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetUserByIdQuery(id), cancellationToken);
    }

    [HttpPatch("{id:guid}/roles")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> ChangeAdminRole(
        Guid id,
        [FromBody] ChangeUserRolesModel model,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new ChangeAdminRoleCommand(id, model.ShouldBeAdmin), cancellationToken);
        return NoContent();
    }
}
