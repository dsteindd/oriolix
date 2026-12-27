namespace WebApp.API.Application.Common;

public sealed record FileDownload(Stream Content, string ContentType, string FileName);
