using Microsoft.AspNetCore.Mvc;

namespace WebApp.API.Controllers;

public static class ControllerExtensions
{
    public static IActionResult FileOrNoContent(this ControllerBase controller, FileDownload? download)
    {
        return download == null
            ? controller.NoContent()
            : controller.File(download.Content, download.ContentType, download.FileName);
    }
}
