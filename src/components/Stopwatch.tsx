import { useEffect, useState } from "react";

interface StopwatchProps {
  startedAt: string | null;
  label?: string;
}

function formatElapsed(milliseconds: number) {
  const totalSeconds = Math.max(
    0,
    Math.floor(milliseconds / 1000)
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export default function Stopwatch({
  startedAt,
  label = "경과 시간",
}: StopwatchProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      250
    );

    return () => window.clearInterval(timer);
  }, []);

  const startTime = startedAt
    ? new Date(startedAt).getTime()
    : Number.NaN;

  const elapsed = Number.isFinite(startTime)
    ? now - startTime
    : 0;

  return (
    <div className="stopwatch" aria-label={label}>
      <span className="stopwatch-label">{label}</span>
      <time className="stopwatch-time">
        {formatElapsed(elapsed)}
      </time>
    </div>
  );
}