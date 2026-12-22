import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Socket } from "socket.io-client";
import Stopwatch from "../components/Stopwatch";
import { createAdminSocket } from "../lib/socket";
import { puzzleRegistry } from "../puzzles/registry";
import type { GameState, Submission } from "../../shared/protocol";

const TOKEN_KEY = "escape-room.admin-token";

export default function AdminPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [tokenInput, setTokenInput] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!token) return;

    const client = createAdminSocket(token);
    setSocket(client);

    client.on("connect", () => {
      setConnected(true);
      setConnectionMessage("");
    });
    client.on("disconnect", () => setConnected(false));
    client.on("connect_error", () => {
      setConnected(false);
      setConnectionMessage("인증에 실패했거나 서버에 연결할 수 없습니다. 관리자 토큰을 확인하세요.");
    });
    client.on("game:state", (state: GameState) => setGameState(state));
    client.on("submission:list", (items: Submission[]) => setSubmissions(items));
    client.on("answer:new", (submission: Submission) => {
      setSubmissions((current) => [
        submission,
        ...current.filter((item) => item.id !== submission.id),
      ]);
    });
    client.on("submission:updated", (updated: Submission) => {
      setSubmissions((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    });

    return () => {
      client.removeAllListeners();
      client.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [token]);

  const currentPuzzle = useMemo(
    () => puzzleRegistry.find((puzzle) => puzzle.id === gameState?.currentPuzzleId),
    [gameState?.currentPuzzleId],
  );
  const currentSubmissions = submissions.filter(
    (submission) => submission.puzzleId === gameState?.currentPuzzleId,
  );
  const currentPuzzleIndex = puzzleRegistry.findIndex(
    (puzzle) => puzzle.id === gameState?.currentPuzzleId,
  );
  const isLastPuzzle = currentPuzzleIndex >= 0 && currentPuzzleIndex === puzzleRegistry.length - 1;
  const pendingCount = submissions.filter((item) => item.status === "pending").length;

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextToken = tokenInput.trim();
    if (!nextToken) return;
    sessionStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setConnectionMessage("서버에 연결 중입니다.");
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setTokenInput("");
    setSocket(null);
    setConnected(false);
    setGameState(null);
    setSubmissions([]);
  }

  function judge(submission: Submission, result: "correct" | "wrong") {
    if (!socket || !connected) return;
    socket.emit(
      "admin:judge",
      { id: submission.id, result },
      (response: { success: boolean; message?: string }) => {
        if (!response?.success) setNotice(response?.message || "판정을 처리하지 못했습니다.");
        else setNotice(result === "correct" ? "정답 처리했습니다." : "오답 처리했습니다.");
      },
    );
  }

  if (!token) {
    return (
      <main className="admin-shell login-shell">
        <form className="login-card" onSubmit={login}>
          <h1 className="login-title">관리자 접속</h1>
          <label className="field-label" htmlFor="admin-token">관리자 토큰</label>
          <input
            id="admin-token"
            className="answer-input"
            type="password"
            value={tokenInput}
            onChange={(event) => setTokenInput(event.target.value)}
            placeholder=".env의 ADMIN_TOKEN"
            autoComplete="current-password"
          />
          <button className="primary-button" type="submit" disabled={!tokenInput.trim()}>
            접속하기
          </button>
          {connectionMessage && <p className="error-message">{connectionMessage}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-actions">
          <span className={`connection-dot ${connected ? "is-connected" : ""}`} />
          <span className="connection-label">{connected ? "연결됨" : "연결 중"}</span>
          <button
            className="text-button"
            type="button"
            disabled={!connected}
            onClick={() => {
              if (!socket || !window.confirm("게임을 처음부터 다시 시작할까요? 제출 내역은 초기화됩니다.")) return;
              socket.emit("admin:reset", {}, (response: { success: boolean; message?: string }) => {
                setNotice(response.success ? "게임을 초기화했습니다." : (response.message || "초기화에 실패했습니다."));
              });
            }}
          >게임 초기화</button>
        </div>
          <button className="text-button" type="button" onClick={logout} style={{ marginLeft: "auto" }}>
            로그아웃
          </button>
      </header>

      {connectionMessage && <p className="error-message">{connectionMessage}</p>}

      <section className="admin-overview">
        <div className="overview-main">
          <div className="section-label">현재 진행 중인 문제</div>
          <h1 className="current-puzzle-title">{currentPuzzle?.title ?? "게임 정보 대기 중"}</h1>
          <div className="current-puzzle-id">{gameState?.currentPuzzleId ?? "—"}</div>
        </div>
        <div className="overview-side">
<div className="overview-timers">
  <Stopwatch
    startedAt={gameState?.startedAt ?? null}
    label="전체 시간"
  />

  <Stopwatch
    startedAt={gameState?.currentPuzzleStartedAt ?? null}
    label="문제 시간"
  />
</div>          <div className="stat-box">
            <span className="stat-number">{pendingCount}</span>
            <span className="stat-label">판정 대기</span>
          </div>
        </div>
      </section>

      {gameState?.completed && (
        <div className="completion-banner">마지막 문제까지 완료했습니다. 참가자 화면은 마지막 문제에 유지됩니다.</div>
      )}

      <section className="submissions-panel">
        <div className="panel-heading submissions-heading">
          <div>
            <h2>답안 제출 내역</h2>
            <p>현재 문제: {currentSubmissions.length}건 · 전체 문제 제출: {submissions.length}건</p>
          </div>
          <span className="small-status">최신순</span>
        </div>

        {!connected ? (
          <div className="empty-state">서버에 연결되면 제출 내역이 표시됩니다.</div>
        ) : submissions.length === 0 ? (
          <div className="empty-state">아직 제출된 답안이 없습니다.</div>
        ) : (
          <div className="submission-list">
            {submissions.map((submission) => {
              const puzzle = puzzleRegistry.find((item) => item.id === submission.puzzleId);
              const isCurrentSubmission = submission.puzzleId === gameState?.currentPuzzleId;

              return (
                <article className="submission-card" key={submission.id}>
                  <div className="submission-topline">
                    <div className="submission-meta">
                      <span className="submission-puzzle">
                        {puzzle?.title ?? submission.puzzleId}
                      </span>{' · '}
                      <time>{new Date(submission.submittedAt).toLocaleTimeString("ko-KR", {
  hour12: false,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3
})}</time>
                    </div>
                    <span className={`status-pill status-${submission.status}`}>
                      {submission.status === "pending" ? "판정 대기" :
                        submission.status === "correct" ? "정답" :
                          submission.status === "wrong" ? "오답" : "다음 문제로 이동하며 종료"}
                    </span>
                  </div>
                  <div className="submission-answer">{submission.answer?.text ?? "(텍스트 답안 없음)"}</div>
                  {submission.status === "pending" && isCurrentSubmission && !gameState?.completed && (
                    <div className="judge-actions">
                      <button className="secondary-button" type="button" onClick={() => judge(submission, "wrong")}>
                        오답 처리
                      </button>
                      <button className="primary-button" type="button" onClick={() => judge(submission, "correct")}>
                        {isLastPuzzle ? "정답 처리 · 마지막 문제 완료" : "정답 처리 · 다음 문제"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
      {/* {notice && <p className="notice-message" role="status">{notice}</p>} */}
    </main>
  );
}
