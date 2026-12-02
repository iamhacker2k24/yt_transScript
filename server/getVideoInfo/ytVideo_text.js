//this will help to get all video trans script 

import { YoutubeTranscript } from 'youtube-transcript';

    export const ytVideo_text = async (yt_url) => {
        try {
            const data = await YoutubeTranscript.fetchTranscript(
                yt_url
            )

            const fullText = data.map(e => e.text).join(' ');
            return { fullText, segments: data };
        } catch (error) {
            console.log(error.message)
            throw error;
        }
    }

