
import { useState, type FormEvent } from "react";
import type { PuzzleProps } from "./types";
import "./Puzzle004.css";

export const puzzleTitle = "4번 문제 | 정답: NICHOLAS";

export default function Puzzle004({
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
    <section className="puzzle004">
      <div className="puzzle004-header">
        <h1 className="puzzle004-title">OKFLTRHA=?</h1>
      </div>

      <form className="puzzle004-form" onSubmit={handleSubmit}>
        <label htmlFor="puzzle004-answer">
          정답 입력
        </label>

        <input
          id="puzzle004-answer"
          type="text"
          placeholder="정답을 입력하세요."
          autoComplete="off"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={!canSubmit || isSending}
        />

        <span className="puzzle004-hint">형식 무관</span>

        <button
          className="puzzle004-submit"
          type="submit"
          disabled={!answer.trim() || !canSubmit || isSending}
        >
          {isSending ? "전송 중..." : "정답 제출하기"}
        </button>
      </form>
    </section>
  );
}
