"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect } from "react";
import { stories } from "@/data";
import { useUniverse } from "@/lib/store";
import { IconButton } from "../bits";
import { RouteSteps } from "../RouteSteps";

const SECONDS = 12;

export function DiscoverPanel() {
  const index = useUniverse((s) => s.story);
  const playing = useUniverse((s) => s.storyPlaying);
  const { showStory, setPlaying } = useUniverse.getState();
  const story = stories[index];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => showStory(index + 1, true), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, index, showStory]);

  return (
    <div onPointerDown={() => playing && setPlaying(false)}>
      <div className="flex items-center" onPointerDown={(e) => e.stopPropagation()}>
        <p className="mr-auto text-sm text-soft tabular-nums">Discovery {index + 1} of {stories.length}</p>
        <IconButton label="Previous discovery" onClick={() => showStory(index - 1, false)}><ChevronLeft size={19} /></IconButton>
        <IconButton label={playing ? "Pause the tour" : "Play the tour"} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={17} /> : <Play size={17} />}</IconButton>
        <IconButton label="Next discovery" onClick={() => showStory(index + 1, false)}><ChevronRight size={19} /></IconButton>
      </div>
      <div className="mt-1 h-0.5 bg-white/8" aria-hidden>
        {playing && <div key={index} className="h-full origin-left bg-cyan" style={{ animation: `fill ${SECONDS}s linear forwards` }} />}
      </div>
      <h2 className="mt-5 text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance" data-testid="story-title">{story.title}</h2>
      <p className="mt-3 mb-6 text-base leading-relaxed text-soft">{story.insight}</p>
      <RouteSteps ids={story.path} />
    </div>
  );
}
