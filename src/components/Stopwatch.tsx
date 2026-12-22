import { useEffect, useState } from "react";

interface StopwatchProps {
  startedAt: string | null;
}

function formatElapsed(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

/** 상위 페이지에 배치되므로 문제 컴포넌트가 바뀌어도 시작 시각은 유지됩니다. */
export default function Stopwatch({ startedAt }: StopwatchProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = startedAt ? now - new Date(startedAt).getTime() : 0;

  return (
    <div className="stopwatch" aria-label="경과 시간">
      <span className="stopwatch-label">경과 시간</span>
      <time className="stopwatch-time">{formatElapsed(elapsed)}</time>
    </div>
  );
}
