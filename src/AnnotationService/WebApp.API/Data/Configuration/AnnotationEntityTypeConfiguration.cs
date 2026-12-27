using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WebApp.API.Models;
using WebApp.API.Models.Annotations;

namespace WebApp.API.Data.Configuration;

/// <summary>
///     Annotations are an entity of their own rather than owned by the audio file: EF loads owned collections with
///     every query for their owner, and a file can have thousands of annotations with many points each.
/// </summary>
public class AnnotationEntityTypeConfiguration : IEntityTypeConfiguration<Annotation>
{
    public void Configure(EntityTypeBuilder<Annotation> builder)
    {
        builder.ToTable("Annotation");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();
        builder.Property(a => a.Confidence).HasDefaultValue(5);
        builder.Property(a => a.CreatedAt).ApplyUtcConversion();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(a => a.AnnotatorId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.OwnsOne(a => a.Primary, label =>
        {
            label.Property(l => l.Name).HasColumnName("PrimaryLabelName");
            label.Property(l => l.AltName).HasColumnName("PrimaryAltName");
        });

        builder.OwnsOne(a => a.Secondary, label =>
        {
            label.Property(l => l.Name).HasColumnName("SecondaryLabelName");
            label.Property(l => l.AltName).HasColumnName("SecondaryAltName");
        });

        builder.OwnsMany(a => a.Points, point =>
        {
            point.ToTable("PolygonPoints");
            point.WithOwner().HasForeignKey(p => p.AnnotationId);
            point.HasKey(p => p.Id);
            point.Property(p => p.Id).ValueGeneratedNever();
            point.Property(p => p.AnnotationId).ValueGeneratedNever();
            point.Property(p => p.Time);
            point.Property(p => p.Frequency);
            point.Property(p => p.Index);
        });
    }
}
