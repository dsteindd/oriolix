using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WebApp.API.Models;
using WebApp.API.Models.Annotations;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Data.Configuration;

public class AudioFileEntityTypeConfiguration : IEntityTypeConfiguration<AudioFile>
{
    public void Configure(EntityTypeBuilder<AudioFile> builder)
    {
        builder.HasKey(af => af.Id);
        builder.Property(af => af.Id)
            .ValueGeneratedNever();
        builder.Property(af => af.Name);
        builder.Property(af => af.Format)
            .HasConversion<string>();
        
        
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(af => af.OwnerId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.Property(af => af.Latitude);
        builder.Property(af => af.Longitude);

        builder.Property(af => af.Duration);
        builder.Property(af => af.SampleRate);

        builder.Property(af => af.IsPreprocessingFinished);
        builder.Property(af => af.HasPreprocessingFailed);
        builder.Property(af => af.PreprocessingRequestedOn)
            .ApplyUtcConversion();

        builder.HasMany(af => af.Annotations)
            .WithOne()
            .HasForeignKey(a => a.FileId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Property(af => af.UploadedOn)
            .ApplyUtcConversion();
        builder.Property(af => af.StartedOn)
            .ApplyUtcConversion();
    }
}