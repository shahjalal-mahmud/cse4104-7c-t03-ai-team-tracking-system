import { fileTypeFromBuffer } from 'file-type';

export const PDF_MIME = 'application/pdf';
export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// Real type from the bytes. Returns { ext, mime } for pdf/docx, otherwise null.
export async function detectFileType(buffer) {
  const t = await fileTypeFromBuffer(buffer);
  if (t?.ext === 'pdf') return { ext: 'pdf', mime: PDF_MIME };
  if (t?.ext === 'docx') return { ext: 'docx', mime: DOCX_MIME };
  return null;
}