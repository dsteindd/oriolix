using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WebApp.API.Migrations
{
    /// <inheritdoc />
    public partial class TrackPreprocessing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "HasPreprocessingFailed",
                table: "AudioFiles",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "PreprocessingRequestedOn",
                table: "AudioFiles",
                type: "datetime(6)",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            // Uploads that got stuck in the past can be processed again right away.
            migrationBuilder.Sql("UPDATE AudioFiles SET PreprocessingRequestedOn = UploadedOn");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HasPreprocessingFailed",
                table: "AudioFiles");

            migrationBuilder.DropColumn(
                name: "PreprocessingRequestedOn",
                table: "AudioFiles");
        }
    }
}
