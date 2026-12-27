using System.Net;
using System.Net.Mail;
using Microsoft.AspNetCore.Identity.UI.Services;

namespace WebApp.API.Infrastructure.Mails;

/// <summary>Sends mails through an SMTP server, or drops them into a directory during development.</summary>
public class SmtpEmailSender(SmtpSettings settings) : IEmailSender
{
    public async Task SendEmailAsync(string email, string subject, string htmlMessage)
    {
        using var message = new MailMessage(
            new MailAddress(settings.FromEmail, settings.FromName),
            new MailAddress(email))
        {
            Subject = subject,
            Body = htmlMessage,
            IsBodyHtml = true
        };

        // An SmtpClient sends one mail at a time, so every mail gets its own.
        using var client = CreateClient();
        await client.SendMailAsync(message);
    }

    private SmtpClient CreateClient()
    {
        if (settings.DeliveryMethod == SmtpDeliveryMethod.SpecifiedPickupDirectory)
        {
            return new SmtpClient
            {
                DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory,
                PickupDirectoryLocation = settings.PickupDirectoryLocation
            };
        }

        return new SmtpClient(settings.Host, settings.Port)
        {
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Credentials = new NetworkCredential(settings.Credentials!.UserName, settings.Credentials.Password),
            EnableSsl = true
        };
    }
}
