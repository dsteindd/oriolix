using Microsoft.EntityFrameworkCore;

namespace WebApp.API.Tests;

public class LoginTests
{
    [Fact]
    public async Task An_account_is_locked_after_five_wrong_passwords_without_revealing_that_it_exists()
    {
        await using var app = new TestApplication();
        var user = await app.AddUser("user");
        var other = await app.AddUser("other");
        var client = new ApiClient(app.CreateClient());

        var answer = await client.TrySignIn("nobody@test.de", "wrong");
        Assert.Contains("locked for 15 minutes", answer);
        for (var i = 0; i < 5; i++)
        {
            Assert.Contains("Invalid login attempt", await client.TrySignIn(user.Email!, "wrong"));
        }

        Assert.Contains("Invalid login attempt", await client.TrySignIn(user.Email!, TestApplication.Password));
        await app.SignIn(other.Email!);

        // The 15 minutes are over.
        await app.Database(context => context.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(
            u => u.SetProperty(x => x.LockoutEnd, DateTimeOffset.UtcNow.AddSeconds(-1))));
        await app.SignIn(user.Email!);
    }
}
