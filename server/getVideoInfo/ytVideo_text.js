//this will help to get all video trans script 

import { YoutubeTranscript } from 'youtube-transcript';

const ytVideo_text = async (yt_url) => {
    try {
        const data = await YoutubeTranscript.fetchTranscript(
            yt_url
        )

        console.log(data)
        // data.map(e => console.log(e.text))
        // console.log("..........................................................")
        // const fullText = data.map(e => e.text).join(' ');
        // console.log(fullText);
        return fullText;
    } catch (error) {
        console.log(error.message)
    }
}

ytVideo_text('https://youtu.be/n8_sKzcoKr8?si=2u2kJZrxmZdIppct')

