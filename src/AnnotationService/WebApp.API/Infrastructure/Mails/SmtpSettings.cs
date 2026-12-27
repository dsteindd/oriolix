using System.Net.Mail;

namespace WebApp.API.Infrastructure.Mails;

public class SmtpSettings
{
    public SmtpDeliveryMethod DeliveryMethod { get; set; }
    public string PickupDirectoryLocation { get; set; } = "/mails";
    public string FromEmail { get; set; } = "support@oriolix.com";
    public string? FromName { get; set; } = "Oriolix";
    public string Host { get; set; } = null!;
    public int Port { get; set; } = 587;
    public Credentials? Credentials { get; set; }

    public void Validate()
    {
        if (string.IsNullOrEmpty(FromEmail))
        {
            throw new InvalidOperationException("Please configure a FromEmail to use email verification");
        }

        if (DeliveryMethod is not (SmtpDeliveryMethod.Network or SmtpDeliveryMethod.SpecifiedPickupDirectory))
        {
            throw new NotSupportedException($"Delivery method {DeliveryMethod} is not supported");
        }

        if (DeliveryMethod == SmtpDeliveryMethod.Network && Credentials == null)
        {
            throw new InvalidOperationException($"Credentials must be set to use delivery method {DeliveryMethod}");
        }
    }
}

public class Credentials
{
    public string UserName { get; set; } = null!;
    public string Password { get; set; } = null!;
}
