import type { APIRoute } from 'astro';
import { getFeeds } from '../../config/advisories';
import { feedResponse } from '../../config/releaseFeeds';

export const GET: APIRoute = ({ site }) => feedResponse(getFeeds(site).warnings);
