using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WebApp.API.Models;
using WebApp.API.Models.LabelSets;

namespace WebApp.API.Data.Configuration;

public class LabelSetEntityTypeConfiguration : IEntityTypeConfiguration<LabelSet>
{
    public void Configure(EntityTypeBuilder<LabelSet> builder)
    {
        builder.HasKey(ls => ls.Id);
        builder.Property(ls => ls.Id);
        builder.Property(ls => ls.Name);
        builder.Property(ls => ls.Description);
        builder.Property(ls => ls.IsPublic)
            .HasConversion<string>();

        builder.HasOne<ApplicationUser>(ls => ls.Creator)
            .WithMany()
            .HasForeignKey(ls => ls.CreatorId);

        builder.HasMany<Label>(ls => ls.Labels)
            .WithOne()
            .HasForeignKey(l => l.LabelSetId);
    }
}