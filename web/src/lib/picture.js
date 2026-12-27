/** A phone photo is 4 MB. As WebP at reading size it is about 150 KB, which
    matters to a school that pays for each one. Moving pictures stay as they are. */
export async function shrink(file) {
  if (!/^image\/(jpeg|png|webp|bmp|heic|heif|avif)$/.test(file.type)) return file;
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
  } catch { return file; } finally { URL.revokeObjectURL(url); } // the server will say what is wrong with it
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const small = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82));
  return small?.type === 'image/webp' && small.size < file.size ? new File([small], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' }) : file;
}
