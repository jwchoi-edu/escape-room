export type AnswerPayload = {
  /** 관리자 화면에 표시할 텍스트 답안 값 */
  text: string;
  /** 향후 자물쇠/버튼 등 커스텀 인터랙션 데이터를 추가할 수 있습니다. */
  [key: string]: unknown;
};

export type SubmissionStatus = "pending" | "correct" | "wrong" | "closed";

export interface Submission {
  id: string;
  puzzleId: string;
  answer: AnswerPayload;
  status: SubmissionStatus;
  submittedAt: string;
  judgedAt: string | null;
}

export interface GameState {
  currentPuzzleId: string;
  startedAt: string;
  completed: boolean;
  currentPuzzleStartedAt: string;
  updatedAt: string;
}

export interface Ack<T = undefined> {
  success: boolean;
  message?: string;
  data?: T;
}
