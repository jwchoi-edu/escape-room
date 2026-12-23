
import { useState, type FormEvent } from "react";
import type { PuzzleProps } from "./types";
import "./Puzzle003.css";

export const puzzleTitle = "3번 문제 | 정답: 산타는 사이코패스이다";

export default function Puzzle003({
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
    <section className="puzzle003">
      <div className="puzzle003-header">
        <h1 className="puzzle003-title">
          일기장에서 숨겨진 내용을 찾으시오.
        </h1>
      </div>

      <form className="puzzle003-form" onSubmit={handleSubmit}>
        <label htmlFor="puzzle003-answer">
          정답 입력
        </label>

        <input
          id="puzzle003-answer"
          type="text"
          placeholder="일기장의 숨겨진 내용을 입력하세요."
          autoComplete="off"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={!canSubmit || isSending}
        />

        <span className="puzzle003-hint">형식 무관</span>

        <button
          className="puzzle003-submit"
          type="submit"
          disabled={!answer.trim() || !canSubmit || isSending}
        >
          {isSending ? "전송 중..." : "정답 제출하기"}
        </button>
      </form>
    </section>
  );
}
