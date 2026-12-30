const ALLOWED_EXTENSIONS = ['.txt', '.md', '.csv', '.json'];
const MAX_CONTENT_CHARS = 12000;

/**
 * Safely validates and truncates a client-read text attachment before
 * passing it to Gemini as part of an event-planning prompt.
 */
export function sanitizeAttachment(attachment) {
  if (!attachment || typeof attachment !== 'object') {
    return null;
  }

  const name = String(attachment.name || '').trim().slice(0, 120);
  const content = String(attachment.content || '').trim();

  if (!name || !content) {
    return null;
  }

  const lowerName = name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      error: `Unsupported file type for "${name}". Please attach a .txt, .md, .csv, or .json file.`,
    };
  }

  const truncated = content.length > MAX_CONTENT_CHARS;
  const safeContent = content.slice(0, MAX_CONTENT_CHARS);

  return {
    name,
    content: safeContent,
    truncated,
  };
}
