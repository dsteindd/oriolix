namespace WebApp.API.Application.Users;

public record UserDto(Guid Id, string? Mail, string FullName, List<string> Roles);
