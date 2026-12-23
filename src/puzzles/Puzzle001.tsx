
import { useState, type FormEvent } from "react";
import type { PuzzleProps } from "./types";
import "./Puzzle001.css";

export const puzzleTitle = "1번 문제 | 정답: B / D";

export default function Puzzle001({
  onSubmit,
  isSending,
  canSubmit,
}: PuzzleProps) {
  const [answer, setAnswer] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = answer.trim();
    if (!text || !canSubmit || isSending) return;

    onSubmit({ text });
  }

  return (
    <section className="puzzle001">
      <div className="puzzle001-header">
        <h1 className="puzzle001-title">선물의 목적지를 찾아라</h1>
      </div>

      <div className="puzzle001-description">
        <p>
          착한 아이들에게 선물을 주려면 집을 헷갈려선 안 된다.
          기억력이 나쁜 산타는 루돌프의 두 눈에 다음 목적지를
          담아두곤 했다.
        </p>

        <p>
          그런데 이상하다. 누군가 루돌프의 두 눈을 단단히
          가려놓았다.
        </p>

        <p className="puzzle001-question">
          가려진 눈 속에 비친 오늘 밤 산타가 방문할 두 집은 어디인가?
        </p>
      </div>

      <form className="puzzle001-form" onSubmit={handleSubmit}>
        <label htmlFor="puzzle001-answer">
          정답 입력
        </label>

        <input
          id="puzzle001-answer"
          type="text"
          placeholder="두 집의 위치를 입력하세요."
          autoComplete="off"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={!canSubmit || isSending}
        />

        <span className="puzzle001-hint">형식 무관</span>

        <button
          className="puzzle001-submit"
          type="submit"
          disabled={!answer.trim() || !canSubmit || isSending}
        >
          {isSending ? "전송 중..." : "정답 제출하기"}
        </button>
      </form>
    </section>
  );
}
