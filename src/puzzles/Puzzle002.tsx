
import { useState, type FormEvent } from "react";
import type { PuzzleProps } from "./types";
import "./Puzzle002.css";

export const puzzleTitle = "2번 문제 | 정답: 911 / 1929";

export default function Puzzle002({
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
    <section className="puzzle002">
      <div className="puzzle002-header">
        <h1 className="puzzle002-title">
          두 자물쇠의 비밀번호는 각각 무엇이었나요?
        </h1>
      </div>

      <form className="puzzle002-form" onSubmit={handleSubmit}>
        <label htmlFor="puzzle002-answer">
          정답 입력
        </label>

        <input
          id="puzzle002-answer"
          type="text"
          placeholder="두 자물쇠의 비밀번호를 입력하세요."
          autoComplete="off"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={!canSubmit || isSending}
        />

        <span className="puzzle002-hint">형식 무관</span>

        <button
          className="puzzle002-submit"
          type="submit"
          disabled={!answer.trim() || !canSubmit || isSending}
        >
          {isSending ? "전송 중..." : "정답 제출하기"}
        </button>
      </form>
    </section>
  );
}
