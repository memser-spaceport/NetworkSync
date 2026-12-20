import logger from '../logger';
import dotenv from 'dotenv';
import { twitterRequest } from './twitterRequest';
dotenv.config();

export interface TwitterUser {
    id: string;
    name: string;
    profile_url: string;
    bio: string;
}

export interface FollowingsResponse {
    followings: TwitterUser[];
    has_next_page: boolean;
    next_cursor?: string;
    status: string;
    msg: string;
    code: number;
}

export async function fetchFollowings(userName: string, cursor?: string): Promise<FollowingsResponse> {
    logger.info(`Starting to fetch followings for user "${userName}"${cursor ? ` with cursor: ${cursor}` : ''}`);
    
    try {
        const params = new URLSearchParams({ pageSize: '200', userName });
        if (cursor) params.set('cursor', cursor);
        const response = await twitterRequest('followings', params);

        if (!response.ok) {
            logger.warn(`API request failed with status ${response.status}: ${response.statusText}`);
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const json: any = await response.json();
        
        // Check API response status
        if (json.status !== 'success') {
            logger.warn(`API returned non-success status: ${json.status}, message: ${json.msg}`);
        }
        
        logger.info(`Received ${json.followings?.length || 0} followings from the API for user "${userName}"`);

        if (!Array.isArray(json.followings) || typeof json.has_next_page !== 'boolean') {
            throw new Error('Invalid followings response');
        }

        const mappedFollowers: TwitterUser[] = (json.followings || []).map((user: any) => {
            if (!user.userName) {
                logger.warn(`Following user missing userName field: ${JSON.stringify(user)}`);
            }
            return {
                id: user.userName?.toLowerCase() || '',
                name: user.name || '',
                profile_url: `https://x.com/${user.userName || ''}`,
                bio: user.description || '',
            };
        });

        logger.info(`Successfully mapped ${mappedFollowers.length} followings for user "${userName}"`);
        
        if (json.has_next_page) {
            logger.info(`More pages available for user "${userName}" with cursor: ${json.next_cursor}`);
        } else {
            logger.info(`Reached last page for user "${userName}"`);
        }

        return {
            followings: mappedFollowers,
            has_next_page: json.has_next_page,
            next_cursor: json.next_cursor,
            status: json.status,
            msg: json.msg,
            code: json.code,
        }
    } catch (error) {
        logger.error(`Error fetching followings for user "${userName}":`, error);

        if (error instanceof TypeError && error.message.includes('fetch')) {
            logger.error(`Network error - check internet connection and API endpoint availability`);
        }

        return {
            followings: [],
            has_next_page: false,
            next_cursor: undefined,
            status: 'error',
            msg: (error as Error).message,
            code: -1,
        }
    }
}