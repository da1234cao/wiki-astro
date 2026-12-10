---
title: "Creating Videos with AI"
description: "An AI-assisted video workflow: write a script, generate narration and subtitles, then assemble the assets into a video."
tags:
  - software
date: 2026-08-23
---
## Introduction

Making a polished video takes time for finding footage and editing. The script is the most important part, though visuals matter too. If you do not need a highly polished production and only want to use video to communicate written information, AI can make the work much easier.

The workflow in this article was inspired by [this video](https://www.bilibili.com/video/BV1skR2BkEke):

<iframe src="https://player.bilibili.com/player.html?bvid=BV1skR2BkEke&autoplay=0" class="external-embed bilibili" allowfullscreen></iframe>

The process is: write the script, generate narration, create subtitles from the audio, and combine the assets into a video.

## Create a video with AI

You can do everything in this section with Doubao; no technical skills are required.

### Write the script

For an informational video, the script is its soul. Original writing matters. I tried asking AI to make a list of trending news stories, but the views were in the single digits.

- On Douyin, news roundups, clip compilations, and reposted news are more likely to be treated as low-originality or repetitive. The result needs substantial information, an editorial perspective, and original work.
- Bilibili may suit a focused news roundup better than a mixture of unrelated topics.

The key is enough input to produce good output. AI speeds up the process, but a person's input bandwidth is still limited. AI is a productivity tool for writing. If a script looks like AI could generate it in a minute or two, it may not be worth making. Everyone's work, life, and knowledge are different, of course.

### Generate narration and subtitles

After writing the script, use AI to generate audio. The audio sets the timing for the rest of the video, but AI cannot easily infer timing directly from the audio. Ask it to extract an SRT subtitle file; each sentence then has a timestamp.

AI can clone your own voice now, but I did not clone mine because I do not like how it sounds. Do not clone someone else's voice without permission; that can create copyright problems. I use AI-generated narration instead.

Text-to-speech services need a TTS provider. Some overseas services have generous free quotas but require a Visa card. Doubao has its own TTS, so you can ask Doubao to generate the narration without dealing with the provider details. For example:

```text
Convert the text into audio and generate SRT subtitles at the same time.
- This is a news video. Use a Chinese-speaking female voice.
- The voice should sound calm, articulate, and brisk.
- First, let's try a short section.
```

### Assemble the video

You can ask AI to use Remotion to turn the assets into a video. I prefer Hyperframes. First create an HTML presentation file:

```text
Read the Markdown and SRT files in this directory and create an HTML file to prepare for video production:
- Add a horizontal segmented navigation bar at the bottom; each segment should jump to its content.
- Do not include subtitles or audio in the HTML.
- Make it look like a polished slide deck with horizontal page transitions, not vertical scrolling.
- Use a light background.
- Each news item has a link. Visit the links, find images, and insert them where appropriate. Skip unsuitable images.
```

Then combine the subtitles, audio, and HTML into a video:

```text
This project has audio, subtitles, and an HTML presentation. Combine them into one video.
- Use the WAV file for audio and the complete SRT as the only timeline.
- Show each news item during the timestamp range of its subtitle.
- Let Hyperframes control page transitions, subtitles, images, and progress animations.
- The computer is powerful enough for parallel work, but never reduce quality for speed. Quality matters most.
```

## Related tools

- [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS): clone your own voice. I tried it; it is interesting.
- [Volcengine TTS](https://www.volcengine.com/product/tts): a TTS API, though I have not found a suitable MCP or skill for it yet.
- [Buzz](https://github.com/chidiwilliams/buzz): extracts SRT subtitles from audio. It crashed for me; Jianying also supports subtitle extraction, but it is paid. Later I gave the audio to Doubao, which extracted subtitles with slightly imperfect timing.
- [NotebookLM](https://notebook.google.com/): can turn text into audio or video.
- [Remotion](https://github.com/remotion-dev/remotion): every frame is a React component and every animation is a JavaScript function.
