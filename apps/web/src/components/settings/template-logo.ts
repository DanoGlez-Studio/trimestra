import { MAX_LOGO_LENGTH, isValidLogo } from "@/lib/pdf/template";

const MAX_SIDE = 600;

/** Shrinks an image in the browser to a logo the PDF can draw. Null when it is not a usable image. */
export async function fileToLogo(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let logo = canvas.toDataURL("image/png");
    if (logo.length > MAX_LOGO_LENGTH) {
      // JPEG has no transparency: put white behind instead of the default black.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, canvas.width, canvas.height);
      logo = canvas.toDataURL("image/jpeg", 0.85);
    }
    return isValidLogo(logo) ? logo : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
