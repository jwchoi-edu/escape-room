import { useEffect, useMemo, useState } from "react";
import type { Socket } from "socket.io-client";
import Stopwatch from "../components/Stopwatch";
import { createPlayerSocket } from "../lib/socket";
import { getPuzzle } from "../puzzles/registry";
import type { AnswerPayload, GameState } from "../../shared/protocol";

export default function PlayerPage() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    const client = createPlayerSocket();
    setSocket(client);

    client.on("connect", () => {
      setConnected(true);
      setConnectionError("");
    });
    client.on("disconnect", () => setConnected(false));
    client.on("connect_error", () => {
      setConnected(false);
      setConnectionError("서버에 연결할 수 없습니다.");
    });
    client.on("game:state", (state: GameState) => {
      setGameState(state);
      setIsSending(false);
    });

    return () => {
      client.removeAllListeners();
      client.disconnect();
    };
  }, []);

  const currentPuzzle = useMemo(
    () => (gameState ? getPuzzle(gameState.currentPuzzleId) : undefined),
    [gameState?.currentPuzzleId],
  );

  function submitAnswer(answer: AnswerPayload) {
    if (!socket || !connected || !gameState || gameState.completed || isSending) return;
    setIsSending(true);
    socket.emit(
      "answer:submit",
      { puzzleId: gameState.currentPuzzleId, answer },
      (response: { success: boolean; message?: string }) => {
        setIsSending(false);
        if (!response?.success) {
          setConnectionError(response?.message || "전송하지 못했습니다. 다시 시도해 주세요.");
        } else {
          setConnectionError("");
        }
      },
    );
  }

  return (
    <main className="player-shell">
      <header className="player-header">
        <div className="header-right">
          <span className={`connection-dot ${connected ? "is-connected" : ""}`} />
          <span className="connection-label">{connected ? "연결됨" : "연결 중"}</span>
<Stopwatch
  startedAt={gameState?.currentPuzzleStartedAt ?? null}
  label="문제 시간"
/>        </div>
      </header>

      <div className="player-content">
        {!gameState ? (
          <p className="muted-message">게임 정보를 불러오는 중입니다.</p>
        ) : !currentPuzzle ? (
          <p className="muted-message">현재 문제를 찾을 수 없습니다.</p>
        ) : (
          <currentPuzzle.Component
            key={currentPuzzle.id}
            onSubmit={submitAnswer}
            isSending={isSending}
            canSubmit={connected && !gameState.completed}
          />
        )}
        {connectionError && <p className="error-message" role="status">{connectionError}</p>}
      </div>
    </main>
  );
}
