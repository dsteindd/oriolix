using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace WebApp.API.Tests;

/// <summary>Talks to the API the way the SPA does: with the login cookie and the antiforgery token.</summary>
public sealed partial class ApiClient(HttpClient http)
{
    private const string AntiforgeryHeader = "X-XSRF-TOKEN";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public HttpClient Http => http;

    public async Task SignIn(string mail, string password)
    {
        Assert.DoesNotContain("Invalid login attempt", await TrySignIn(mail, password));

        var session = await Get<JsonElement>("/api/account/session");
        Assert.Equal(mail, session.GetProperty("user").GetProperty("name").GetString());

        http.DefaultRequestHeaders.Remove(AntiforgeryHeader);
        http.DefaultRequestHeaders.Add(AntiforgeryHeader, session.GetProperty("antiforgeryToken").GetString());
    }

    /// <summary>Returns the page that the browser shows afterwards.</summary>
    public async Task<string> TrySignIn(string mail, string password)
    {
        var page = await http.GetStringAsync("/Identity/Account/Login");
        var response = await http.PostAsync("/Identity/Account/Login", new FormUrlEncodedContent(
            new Dictionary<string, string>
            {
                ["Input.Email"] = mail,
                ["Input.Password"] = password,
                ["__RequestVerificationToken"] = PageToken().Match(page).Groups[1].Value
            }));
        return await response.Content.ReadAsStringAsync();
    }

    public void ForgetAntiforgeryToken() => http.DefaultRequestHeaders.Remove(AntiforgeryHeader);

    public async Task<T> Get<T>(string path)
    {
        return (await http.GetFromJsonAsync<T>(path, JsonOptions))!;
    }

    public Task<HttpResponseMessage> Send(HttpMethod method, string path, object? body = null)
    {
        return http.SendAsync(new HttpRequestMessage(method, path)
        {
            Content = body == null ? null : JsonContent.Create(body)
        });
    }

    public Task<HttpResponseMessage> Upload(string path, string fileName, string contentType, byte[] content)
    {
        var file = new ByteArrayContent(content);
        file.Headers.ContentType = new(contentType);
        return http.PostAsync(path, new MultipartFormDataContent { { file, "file", fileName } });
    }

    [GeneratedRegex("__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex PageToken();
}
