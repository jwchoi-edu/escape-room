import type { ComponentType } from "react";
import type { AnswerPayload } from "../../shared/protocol";

export interface PuzzleProps {
  onSubmit: (answer: AnswerPayload) => void;
  isSending: boolean;
  canSubmit: boolean;
}

export type PuzzleComponent = ComponentType<PuzzleProps>;
