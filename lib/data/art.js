const INSTAGRAM_URL = 'https://instagram-scraper-2022.p.rapidapi.com/ig/posts/';
const USER_ID = '2164355771'; // a_painting_a_day_

const toDataUrl = (buffer, contentType) => {
  const bytes = new Uint8Array(buffer);
  // Chunked to keep the intermediate string off the stack limit.
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:${contentType};base64,${btoa(binary)}`;
};

/**
 * Satori cannot fetch remote images itself on Workers, so the artwork is
 * inlined as a data URL rather than referenced by URL.
 */
export const getArt = async env => {
  const response = await fetch(`${INSTAGRAM_URL}?id_user=${USER_ID}`, {
    headers: {
      'X-RapidAPI-Key': env.rapid_api_key,
      'X-RapidAPI-Host': env.rapid_api_host_instagram,
    },
  });

  if (!response.ok) {
    throw new Error(`instagram scraper responded ${response.status}`);
  }

  const json = await response.json();
  const node = json?.data?.user?.edge_owner_to_timeline_media?.edges?.[0]?.node;

  if (!node?.display_url) {
    throw new Error('instagram scraper returned no image');
  }

  const image = await fetch(node.display_url);

  if (!image.ok) {
    throw new Error(`artwork image responded ${image.status}`);
  }

  const contentType = image.headers.get('content-type') || 'image/jpeg';

  return {
    text: node.edge_media_to_caption?.edges?.[0]?.node?.text ?? '',
    url: toDataUrl(await image.arrayBuffer(), contentType),
  };
};
