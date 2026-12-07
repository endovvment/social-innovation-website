export const kindleAsinPattern = /^[A-Z0-9]{10}$/;

export function kindleAsin(urls: string[]) {
  for (const url of urls) {
    const match = url.match(/^https:\/\/(?:www\.)?amazon\.com\/dp\/([A-Z0-9]{10})(?:[/?#]|$)/);
    if (match) return match[1];
  }
}
