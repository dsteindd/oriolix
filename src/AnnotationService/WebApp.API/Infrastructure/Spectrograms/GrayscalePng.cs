using System.Buffers.Binary;
using System.IO.Compression;
using System.IO.Hashing;
using WebApp.API.Application.Files;

namespace WebApp.API.Infrastructure.Spectrograms;

/// <summary>
///     Reads and writes the one kind of PNG that the worker produces: 8-bit greyscale without interlacing. General
///     imaging libraries reject images as wide as the spectrogram of a recording of several hours.
/// </summary>
public static class GrayscalePng
{
    private const int HeaderLength = 13;
    private const byte SubFilter = 1;

    private static ReadOnlySpan<byte> Signature => [0x89, (byte)'P', (byte)'N', (byte)'G', 0x0D, 0x0A, 0x1A, 0x0A];

    /// <summary>Only reads the start of the image.</summary>
    public static async Task<SpectrogramSize> ReadSizeAsync(Stream stream, CancellationToken cancellationToken)
    {
        // The header is always the first chunk: the signature, 8 bytes of length and type, then width and height.
        var start = new byte[Signature.Length + 16];
        await stream.ReadExactlyAsync(start, cancellationToken);
        if (!start.AsSpan().StartsWith(Signature)) throw new InvalidDataException("Not a PNG image");

        return new SpectrogramSize(
            BinaryPrimitives.ReadInt32BigEndian(start.AsSpan(^8)),
            BinaryPrimitives.ReadInt32BigEndian(start.AsSpan(^4)));
    }

    public static GrayscaleImage Read(Stream stream)
    {
        Span<byte> signature = stackalloc byte[Signature.Length];
        stream.ReadExactly(signature);
        if (!signature.SequenceEqual(Signature)) throw new InvalidDataException("Not a PNG image");

        byte[]? header = null;
        var compressed = new MemoryStream();
        Span<byte> prefix = stackalloc byte[8];
        while (true)
        {
            stream.ReadExactly(prefix);
            var length = BinaryPrimitives.ReadInt32BigEndian(prefix);
            var type = prefix[4..];
            if (type.SequenceEqual("IEND"u8)) break;

            ArgumentOutOfRangeException.ThrowIfNegative(length);
            var data = new byte[length];
            stream.ReadExactly(data);
            stream.ReadExactly(prefix[..4]); // Checksum: zlib has its own for the pixels.

            if (type.SequenceEqual("IHDR"u8)) header = data;
            else if (type.SequenceEqual("IDAT"u8)) compressed.Write(data);
        }

        // Bit depth 8, colour type greyscale, and default compression, filter method and interlacing.
        if (header is not [_, _, _, _, _, _, _, _, 8, 0, 0, 0, 0])
        {
            throw new InvalidDataException("Only 8-bit greyscale images without interlacing are supported");
        }

        var width = BinaryPrimitives.ReadInt32BigEndian(header);
        var height = BinaryPrimitives.ReadInt32BigEndian(header.AsSpan(4));
        compressed.Position = 0;
        return new GrayscaleImage(Decompress(compressed, width, height), width, height);
    }

    public static void Write(Stream stream, GrayscaleImage image)
    {
        stream.Write(Signature);

        Span<byte> header = stackalloc byte[HeaderLength];
        header.Clear();
        BinaryPrimitives.WriteInt32BigEndian(header, image.Width);
        BinaryPrimitives.WriteInt32BigEndian(header[4..], image.Height);
        header[8] = 8;
        WriteChunk(stream, "IHDR"u8, header);

        // The browser caches the result, so speed matters more than the last few percent of size.
        var compressed = new MemoryStream();
        using (var zlib = new ZLibStream(compressed, CompressionLevel.Fastest, leaveOpen: true))
        {
            var line = new byte[image.Width + 1];
            line[0] = SubFilter;
            for (var y = 0; y < image.Height; y++)
            {
                var row = image.Row(y);
                line[1] = row[0];
                for (var x = 1; x < row.Length; x++) line[x + 1] = (byte)(row[x] - row[x - 1]);
                zlib.Write(line);
            }
        }

        WriteChunk(stream, "IDAT"u8, compressed.GetBuffer().AsSpan(0, (int)compressed.Length));
        WriteChunk(stream, "IEND"u8, []);
    }

    private static void WriteChunk(Stream stream, ReadOnlySpan<byte> type, ReadOnlySpan<byte> data)
    {
        Span<byte> number = stackalloc byte[4];
        BinaryPrimitives.WriteInt32BigEndian(number, data.Length);
        stream.Write(number);
        stream.Write(type);
        stream.Write(data);

        var checksum = new Crc32();
        checksum.Append(type);
        checksum.Append(data);
        BinaryPrimitives.WriteUInt32BigEndian(number, checksum.GetCurrentHashAsUInt32());
        stream.Write(number);
    }

    private static byte[] Decompress(Stream compressed, int width, int height)
    {
        var pixels = new byte[checked(width * height)];
        using var zlib = new ZLibStream(compressed, CompressionMode.Decompress);

        var above = new byte[width].AsSpan();
        for (var y = 0; y < height; y++)
        {
            var filter = zlib.ReadByte();
            var row = pixels.AsSpan(y * width, width);
            zlib.ReadExactly(row);
            Unfilter(filter, row, above);
            above = row;
        }

        return pixels;
    }

    /// <summary>Every row is stored as the difference to a prediction made from its left and upper neighbours.</summary>
    private static void Unfilter(int filter, Span<byte> row, ReadOnlySpan<byte> above)
    {
        switch (filter)
        {
            case 0:
                break;
            case SubFilter:
                for (var x = 1; x < row.Length; x++) row[x] += row[x - 1];
                break;
            case 2:
                for (var x = 0; x < row.Length; x++) row[x] += above[x];
                break;
            case 3:
                row[0] += (byte)(above[0] / 2);
                for (var x = 1; x < row.Length; x++) row[x] += (byte)((row[x - 1] + above[x]) / 2);
                break;
            case 4:
                row[0] += above[0];
                for (var x = 1; x < row.Length; x++) row[x] += Paeth(row[x - 1], above[x], above[x - 1]);
                break;
            default:
                throw new InvalidDataException($"Unknown PNG filter {filter}");
        }
    }

    private static byte Paeth(byte left, byte above, byte aboveLeft)
    {
        var estimate = left + above - aboveLeft;
        var toLeft = Math.Abs(estimate - left);
        var toAbove = Math.Abs(estimate - above);
        var toAboveLeft = Math.Abs(estimate - aboveLeft);

        if (toLeft <= toAbove && toLeft <= toAboveLeft) return left;
        return toAbove <= toAboveLeft ? above : aboveLeft;
    }
}
