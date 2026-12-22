import { useState, type FormEvent } from "react";
import type { PuzzleProps } from "./types";

/** 관리자 화면에 표시되는 문제 제목입니다. */
export const puzzleTitle = "2번 문제";

/** 문제 001 전용 화면. 다른 문제는 별도 파일로 자유롭게 구현합니다. */
export default function Puzzle002({ onSubmit, isSending, canSubmit }: PuzzleProps) {
  const [answer, setAnswer] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = answer.trim();
    if (!text || !canSubmit || isSending) return;

    // 서버로 전달되는 정답은 텍스트를 포함한 JSON입니다.
    onSubmit({ text: text });
  }

  return (
    <section className="puzzle-card">
      <h1 className="puzzle-title">asdasdf?</h1>
      <form className="answer-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="answer-input">정답</label>
        <input
          id="answer-input"
          className="answer-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          placeholder="정답 입력"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={!canSubmit || isSending}
        />
        <button
          className="primary-button"
          type="submit"
          disabled={!answer.trim() || !canSubmit || isSending}
        >
          {isSending ? "전송 중…" : "전송하기"}
        </button>
      </form>
    </section>
  );
}
