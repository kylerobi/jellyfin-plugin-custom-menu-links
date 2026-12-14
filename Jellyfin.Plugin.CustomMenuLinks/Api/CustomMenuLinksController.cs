using Jellyfin.Plugin.CustomMenuLinks.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.CustomMenuLinks.Api;

[ApiController]
[Route("CustomMenuLinks")]
public class CustomMenuLinksController : ControllerBase
{
    /// <summary>
    /// The links and how to show them, for the web client script (images in place of icons, one group with Home).
    /// Anonymous like config.json, which lists the same links.
    /// </summary>
    [AllowAnonymous]
    [HttpGet("Links")]
    public ActionResult Links()
    {
        var config = Plugin.Instance?.Configuration;
        var links = (config?.Links ?? new())
            .Where(ConfigJsonHook.IsShown)
            .Select(l =>
            {
                var image = (l.ImageUrl ?? string.Empty).Trim();
                var hasImage = ConfigJsonHook.IsSafeImage(image);
                return new { Name = l.Name.Trim(), Url = l.Url.Trim(), Icon = (l.Icon ?? string.Empty).Trim(), ImageUrl = hasImage ? image : string.Empty, TintImage = hasImage && l.TintImage };
            })
            .ToList();
        Response.Headers.CacheControl = "no-store";
        return Ok(new { JoinMainSection = config?.JoinMainSection ?? true, ShowInHeader = config?.ShowInHeader ?? false, Links = links });
    }

    [AllowAnonymous]
    [HttpGet("client.js")]
    public ActionResult Client()
    {
        var stream = typeof(Plugin).Assembly.GetManifestResourceStream(typeof(Plugin).Namespace + ".Web.client.js");
        if (stream is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=86400";
        return File(stream, "application/javascript; charset=utf-8");
    }

    /// <summary>Admin only: the raw image bytes are the request body.</summary>
    [Authorize(Policy = "RequiresElevation")]
    [HttpPost("Images")]
    [RequestSizeLimit(ImageStore.MaxBytes)]
    public async Task<ActionResult> UploadImage()
    {
        using var buffer = new MemoryStream();
        await Request.Body.CopyToAsync(buffer, HttpContext.RequestAborted).ConfigureAwait(false);
        if (buffer.Length == 0)
        {
            return BadRequest("The upload was empty.");
        }

        if (buffer.Length > ImageStore.MaxBytes)
        {
            return StatusCode(StatusCodes.Status413PayloadTooLarge, "Images must be 2 MB or smaller.");
        }

        var data = buffer.ToArray();
        var extension = ImageStore.DetectExtension(data);
        if (extension is null)
        {
            return BadRequest("Only PNG, JPEG, GIF, WebP, SVG and ICO images are supported.");
        }

        if (extension == "png" && !ImageStore.IsCompletePng(data))
        {
            return BadRequest("This PNG file is incomplete or damaged, so only part of it would show. Try exporting or downloading it again.");
        }

        var fileName = ImageStore.Save(data, extension);
        return Ok(new { Url = ImageStore.UrlPrefix + fileName });
    }

    /// <summary>Browsers fetch &lt;img&gt; sources without Jellyfin's auth header, so this is anonymous. File names are random.</summary>
    [AllowAnonymous]
    [HttpGet("Images/{fileName}")]
    public ActionResult GetImage([FromRoute] string fileName)
    {
        if (!ImageStore.IsValidFileName(fileName))
        {
            return NotFound();
        }

        var path = Path.Combine(ImageStore.Folder, fileName);
        if (!System.IO.File.Exists(path))
        {
            return NotFound();
        }

        Response.Headers["X-Content-Type-Options"] = "nosniff";
        // Inside <img> an SVG never runs scripts, but opening its URL directly would. This blocks scripts and anything
        // else active while still allowing inline styles and gradients.
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox";
        Response.Headers["Cache-Control"] = "public, max-age=31536000, immutable";
        return PhysicalFile(path, ImageStore.GetContentType(fileName));
    }
}
