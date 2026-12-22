import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { PuzzleProps } from "./types";
import "./Puzzle003.css";

/** 관리자 화면에 표시되는 문제 제목입니다. */
export const puzzleTitle = "3번 문제 - 자물쇠";

const DIAL_COUNT = 3;
const DIGIT_COUNT = 10;
const STEP_DEGREES = 360 / DIGIT_COUNT;

type DragState = {
  pointerId: number;
  lastAngle: number;
  accumulatedAngle: number;
  startValue: number;
};

interface DialWheelProps {
  index: number;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

function normalizeDigit(value: number) {
  return ((value % DIGIT_COUNT) + DIGIT_COUNT) % DIGIT_COUNT;
}

function pointerAngle(event: ReactPointerEvent<SVGSVGElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - (rect.left + rect.width / 2);
  const y = event.clientY - (rect.top + rect.height / 2);
  return (Math.atan2(y, x) * 180) / Math.PI;
}

function DialWheel({ index, value, disabled, onChange }: DialWheelProps) {
  const dragRef = useRef<DragState | null>(null);

  function rotateBy(amount: number) {
    if (disabled) return;
    onChange(normalizeDigit(value + amount));
  }

  function handlePointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      lastAngle: pointerAngle(event),
      accumulatedAngle: 0,
      startValue: value,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || disabled) return;

    const nextAngle = pointerAngle(event);
    let delta = nextAngle - drag.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    drag.accumulatedAngle += delta;
    drag.lastAngle = nextAngle;

    const steps = Math.round(drag.accumulatedAngle / STEP_DEGREES);
    onChange(normalizeDigit(drag.startValue + steps));
  }

  function stopDragging(event: ReactPointerEvent<SVGSVGElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  }

  return (
    <div className="lock-dial-column">
      <div className="lock-dial-label">다이얼 {index + 1}</div>
      <svg
        className={`lock-dial ${disabled ? "is-disabled" : ""}`}
        viewBox="0 0 120 120"
        role="slider"
        aria-label={`${index + 1}번 다이얼`}
        aria-valuemin={0}
        aria-valuemax={9}
        aria-valuenow={value}
        aria-valuetext={`${value}`}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onLostPointerCapture={stopDragging}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowRight") {
            event.preventDefault();
            rotateBy(1);
          } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
            event.preventDefault();
            rotateBy(-1);
          }
        }}
      >
        <circle cx="60" cy="60" r="56" className="lock-dial-outer" />
        <circle cx="60" cy="60" r="49" className="lock-dial-track" />
        <g
          className="lock-dial-rotor"
          style={{ transform: `rotate(${-value * STEP_DEGREES}deg)`, transformOrigin: "60px 60px" }}
        >
          {Array.from({ length: DIGIT_COUNT }, (_, digit) => {
            const angle = ((digit * STEP_DEGREES - 90) * Math.PI) / 180;
            const x = 60 + Math.cos(angle) * 39;
            const y = 60 + Math.sin(angle) * 39;

            return (
              <g key={digit}>
                <line
                  x1={60 + Math.cos(angle) * 46}
                  y1={60 + Math.sin(angle) * 46}
                  x2={60 + Math.cos(angle) * 50}
                  y2={60 + Math.sin(angle) * 50}
                  className="lock-dial-tick"
                />
                <text
                  x={x}
                  y={y}
                  className={`lock-dial-number ${digit === value ? "is-selected" : ""}`}
                  dominantBaseline="central"
                  textAnchor="middle"
                >
                  {digit}
                </text>
              </g>
            );
          })}
        </g>
        <path d="M 52 5 L 68 5 L 60 17 Z" className="lock-dial-pointer" />
        <circle cx="60" cy="60" r="12" className="lock-dial-hub" />
        <circle cx="60" cy="60" r="4" className="lock-dial-hub-center" />
      </svg>
      <div className="lock-dial-controls">
        <button
          type="button"
          aria-label={`${index + 1}번 다이얼 한 칸 감소`}
          onClick={() => rotateBy(-1)}
          disabled={disabled}
        >
          −
        </button>
        <button
          type="button"
          aria-label={`${index + 1}번 다이얼 한 칸 증가`}
          onClick={() => rotateBy(1)}
          disabled={disabled}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** 세 개의 회전 다이얼을 조작해 조합을 제출하는 자물쇠 문제입니다. */
export default function Puzzle003({ onSubmit, isSending, canSubmit }: PuzzleProps) {
  const [digits, setDigits] = useState<[number, number, number]>([0, 0, 0]);
  const disabled = !canSubmit || isSending;
  const combination = digits.join("");

  function updateDigit(index: number, value: number) {
    setDigits((current) =>
      current.map((digit, currentIndex) =>
        currentIndex === index ? normalizeDigit(value) : digit,
      ) as [number, number, number],
    );
  }

  function handleSubmit() {
    if (disabled) return;

    // 관리자 화면에는 예: { text: "042" } 형태로 전달됩니다.
    onSubmit({ text: combination });
  }

  return (
    <section className="puzzle-card puzzle-lock-card">
      <div className="puzzle-eyebrow">문제 03</div>
      <h1 className="puzzle-title">자물쇠를 열어라</h1>
      <p className="lock-instructions">
        다이얼을 드래그하거나 아래 버튼을 눌러 숫자를 맞춰보세요.
      </p>

      <div className="combination-lock" aria-label="세 자리 숫자 자물쇠">
        <div className="lock-shackle" aria-hidden="true" />
        <div className="lock-body">
          <div className="lock-brand">COMBINATION LOCK</div>
          <div className="lock-dials">
            {digits.map((digit, index) => (
              <DialWheel
                key={index}
                index={index}
                value={digit}
                disabled={disabled}
                onChange={(value) => updateDigit(index, value)}
              />
            ))}
          </div>
          <div className="lock-readout" aria-live="polite">
            {digits.map((digit, index) => (
              <span key={index} className="lock-readout-digit">{digit}</span>
            ))}
          </div>
          <div className="lock-bottom-mark" aria-hidden="true">
            TURN · SET · SUBMIT
          </div>
        </div>
      </div>

      <button
        className="primary-button lock-submit-button"
        type="button"
        onClick={handleSubmit}
        disabled={disabled}
      >
        {isSending ? "전송 중…" : "현재 조합 제출하기"}
      </button>
    </section>
  );
}
