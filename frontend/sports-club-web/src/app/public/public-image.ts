const SPORT_PHOTOS: Record<string, string> = {
  cricket: 'photo-1531415074968-036ba1b575da',
  football: 'photo-1579952363873-27f3bade9f55',
  badminton: 'photo-1626224583764-f87db24ac4ea',
  basketball: 'photo-1546519638-68e109498ffc',
  tennis: 'photo-1622279457486-62dcc4a431d6',
  swimming: 'photo-1530549387789-4c1017266635'
};

export function sportPhoto(name: string): string {
  const photoId = SPORT_PHOTOS[name.toLowerCase()] ?? 'photo-1461896836934-ffe607ba8211';
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=82`;
}
