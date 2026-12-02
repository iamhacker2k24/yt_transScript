// youtube video to extract title, description, author.name, viewCount, lengthSeconds, thumbnails, keywords, publishDate

import axios from 'axios'
import * as cheerio from 'cheerio';


    export async function getYouTubeInfo(yt_url) {

        const { data } = await axios.get(yt_url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const $ = cheerio.load(data);
        const title = $('meta[name="title"]').attr('content');
        const thumbnail = $('meta[property="og:image"]').attr('content');
        const channelMatch = data.match(/"ownerChannelName":"(.*?)"/);
        const viewsMatch = data.match(/"viewCount":"(\d+)"/);
        const durationMatch = data.match(/"lengthSeconds":"(\d+)"/);

        //Full description from page JSON 

        const descriptionMatch = data.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
        const description = descriptionMatch?.[1]
            .replace(/\\n/g, '\n')   // convert \n to real newlines
            .replace(/\\"/g, '"')    // convert \" to real quotes
            .replace(/\\\\/g, '\\')  // convert \\ to single backslash
            ?? 'Not found';

        const likesMatch =
            data.match(/"likeCount":"(\d+)"/) ||
            data.match(/{"likeCount":(\d+)/);

        // console.log('Title:', title);
        // console.log('Description:', description);
        // console.log('Thumbnail:', thumbnail);
        // console.log('Channel:', channelMatch?.[1]);
        // console.log('Views:', viewsMatch?.[1]);
        // console.log('Duration:', durationMatch?.[1], 'seconds');
        // console.log('Likes:', likesMatch?.[1] ?? 'Not publicly available');

        return {
            'Title': title,
            'Description': description,
            'Thumbnail': thumbnail,
            'Channel': channelMatch?.[1],
            'Views': viewsMatch?.[1],
            'Duration': durationMatch?.[1],
            'Likes': likesMatch?.[1] ?? 'Not publicly available'
        }
    }