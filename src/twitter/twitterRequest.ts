/** Only the dedicated token may leave the original TwitterAPI.io origin. */
export function twitterRequest(path: string, params: URLSearchParams) {
    const origin = process.env.TWITTER_COMPAT_ORIGIN?.trim();
    const token = process.env.TWITTER_COMPAT_TOKEN?.trim();
    if (Boolean(origin) !== Boolean(token)) {
        throw new Error('Set TWITTER_COMPAT_ORIGIN and TWITTER_COMPAT_TOKEN together');
    }

    const base = new URL(origin || 'https://api.twitterapi.io');
    if (base.protocol !== 'https:' || base.href !== base.origin + '/') {
        throw new Error('Expected a bare HTTPS origin for the Twitter API');
    }
    const key = token || process.env.TWITTER_API_TOKEN;
    if (!key) throw new Error('Missing Twitter API token');

    return fetch(`${base.origin}/twitter/user/${path}?${params}`, {
        method: 'GET',
        redirect: 'error',
        headers: { 'x-api-key': key },
    });
}
