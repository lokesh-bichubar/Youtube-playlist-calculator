// --- CONFIGURATION ---
const API_KEY = 'B62WBjsmWlJGdIXGGczjiP6CstuRWqx7NzB1yM5r'; 
// ---------------------

const calcBtn = document.getElementById('calcBtn');
const playlistInput = document.getElementById('playlistUrl');
const resultDiv = document.getElementById('result');
const errorMsg = document.getElementById('error-msg');
const videoCountEl = document.getElementById('videoCount');
const totalDurationEl = document.getElementById('totalDuration');
const avgDurationEl = document.getElementById('avgDuration');

calcBtn.addEventListener('click', calculateLength);

async function calculateLength() {
    // Reset UI
    resultDiv.classList.add('hidden');
    errorMsg.classList.add('hidden');
    calcBtn.innerText = "Calculating...";
    
    const url = playlistInput.value;
    const playlistId = extractPlaylistId(url);

    if (!playlistId) {
        showError("Invalid Playlist URL");
        return;
    }

    try {
        // 1. Fetch videos in playlist
        let videoIds = [];
        let nextPageToken = '';
        
        // Loop to handle playlists with > 50 videos
        do {
            const response = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${playlistId}&key=${API_KEY}&pageToken=${nextPageToken}`);
            const data = await response.json();
            
            if (data.error) throw new Error(data.error.message);

            data.items.forEach(item => {
                videoIds.push(item.contentDetails.videoId);
            });

            nextPageToken = data.nextPageToken || '';

        } while (nextPageToken);

        // 2. Fetch video durations (Batching IDs in groups of 50)
        let totalSeconds = 0;
        
        for (let i = 0; i < videoIds.length; i += 50) {
            const chunk = videoIds.slice(i, i + 50).join(',');
            const videoResponse = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${chunk}&key=${API_KEY}`);
            const videoData = await videoResponse.json();

            videoData.items.forEach(video => {
                const duration = video.contentDetails.duration;
                totalSeconds += parseDuration(duration);
            });
        }

        // 3. Display Results
        displayResults(videoIds.length, totalSeconds);

    } catch (error) {
        console.error(error);
        showError("Error: Check Console or API Key Limits");
    } finally {
        calcBtn.innerText = "Calculate Duration";
    }
}

// Helper: Extract ID from URL
function extractPlaylistId(url) {
    try {
        // Handle full URLs and short links
        const reg = /[&?]list=([^&]+)/i;
        const match = reg.exec(url);
        return match ? match[1] : null;
    } catch (e) {
        return null;
    }
}

// Helper: Convert ISO 8601 (PT1H2M) to Seconds
function parseDuration(duration) {
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    const hours = (parseInt(match && match[1]) || 0);
    const minutes = (parseInt(match && match[2]) || 0);
    const seconds = (parseInt(match && match[3]) || 0);
    return (hours * 3600) + (minutes * 60) + seconds;
}

// Helper: Show Results
function displayResults(count, totalSeconds) {
    const avgSeconds = count > 0 ? totalSeconds / count : 0;

    videoCountEl.innerText = count;
    totalDurationEl.innerText = formatTime(totalSeconds);
    avgDurationEl.innerText = formatTime(avgSeconds);
    
    resultDiv.classList.remove('hidden');
}

// Helper: Format Seconds to HH:MM:SS
function formatTime(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${h}h ${m}m ${s}s`;
}

function showError(msg) {
    errorMsg.innerText = msg;
    errorMsg.classList.remove('hidden');
    calcBtn.innerText = "Calculate Duration";
}