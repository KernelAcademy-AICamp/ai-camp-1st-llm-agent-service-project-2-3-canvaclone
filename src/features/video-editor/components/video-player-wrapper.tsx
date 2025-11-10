"use client";

import { useEffect, useRef } from "react";
import videojs from "video.js";
import "video.js/dist/video-js.css";

interface VideoPlayerWrapperProps {
  onMount?: (playerInstance: any) => void;
  videoUrl?: string;
}

export const VideoPlayerWrapper = ({ onMount, videoUrl }: VideoPlayerWrapperProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<any>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    // Initialize video.js player
    const player = videojs(videoRef.current, {
      controls: true,
      autoplay: false,
      preload: "auto",
      fluid: true,
      aspectRatio: "16:9",
    });

    playerRef.current = player;

    if (videoUrl) {
      player.src({ src: videoUrl, type: "video/mp4" });
    }

    if (onMount) {
      onMount(player);
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
      }
    };
  }, []);

  return (
    <div data-vjs-player style={{ width: "100%", height: "100%" }}>
      <video ref={videoRef} className="video-js vjs-default-skin" />
    </div>
  );
};
