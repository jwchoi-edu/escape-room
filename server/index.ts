import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { Server } from "socket.io";
import Database from "better-sqlite3";
import { comparePuzzleFileNames, puzzleIdFromFilename, puzzleTitleFromFilename, type PuzzleMeta } from "../shared/puzzles";
import type { AnswerPayload, GameState, Submission } from "../shared/protocol";

const PORT = Number(process.env.PORT || 3001);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";

if (!ADMIN_TOKEN || ADMIN_TOKEN === "replace-this-with-a-long-random-secret") {
  console.warn("[warning] .env의 ADMIN_TOKEN을 임의의 긴 값으로 변경하세요.");
}

const puzzleDirectory = path.resolve(process.cwd(), "src/puzzles");

/**
 * The server scans the same Puzzle*.tsx filenames as the Vite client.
 * This function is called on startup, reset, and each correct judgement so
 * newly added puzzle files are picked up without editing a second manifest.
 */
function readPuzzleManifest(): PuzzleMeta[] {
  if (!existsSync(puzzleDirectory)) {
    throw new Error(`문제 디렉터리를 찾을 수 없습니다: ${puzzleDirectory}`);
  }

  const files = readdirSync(puzzleDirectory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^Puzzle.+\.tsx$/.test(entry.name))
    .map((entry) => entry.name)
    .sort(comparePuzzleFileNames);

  const puzzles = files.map((fileName) => ({
    id: puzzleIdFromFilename(fileName),
    title: puzzleTitleFromFilename(fileName),
    fileName,
  }));

  const ids = puzzles.map((puzzle) => puzzle.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Puzzle*.tsx 파일에서 중복된 문제 ID가 생성되었습니다.");
  }

  return puzzles;
}

const initialPuzzles = readPuzzleManifest();
if (initialPuzzles.length === 0) {
  throw new Error("src/puzzles/ 디렉터리에 Puzzle*.tsx 파일이 없습니다.");
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "32kb" }));

const dataDirectory = path.resolve(process.cwd(), "data");
mkdirSync(dataDirectory, { recursive: true });
const db = new Database(path.join(dataDirectory, "escape.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS game_state (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    current_puzzle_id TEXT NOT NULL,
    started_at TEXT NOT NULL,
    current_puzzle_started_at TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    puzzle_id TEXT NOT NULL,
    answer_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    submitted_at TEXT NOT NULL,
    judged_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_submissions_puzzle_time
    ON submissions(puzzle_id, submitted_at DESC);
`);

// 서버가 시작될 때마다 새 게임 세션으로 시작합니다.
// 실행 중에는 SQLite를 사용해 브라우저 재접속/새로고침을 지원하지만,
// 서버 프로세스가 재시작되면 이전 제출 내역과 진행 상태는 모두 폐기합니다.
const startedAt = new Date().toISOString();

db.prepare("DELETE FROM submissions").run();

db.prepare(`
  INSERT INTO game_state (
    singleton,
    current_puzzle_id,
    started_at,
    current_puzzle_started_at,
    completed,
    updated_at
  )
  VALUES (1, ?, ?, ?, 0, ?)

  ON CONFLICT(singleton) DO UPDATE SET
    current_puzzle_id = excluded.current_puzzle_id,
    started_at = excluded.started_at,
    current_puzzle_started_at = excluded.current_puzzle_started_at,
    completed = 0,
    updated_at = excluded.updated_at
`).run(
  initialPuzzles[0].id,
  startedAt,
  startedAt,
  startedAt
);

function readGameState(): GameState {
  const row = db.prepare(
    "SELECT * FROM game_state WHERE singleton = 1"
  ).get() as {
    current_puzzle_id: string;
    started_at: string;
    current_puzzle_started_at: string | null;
    completed: number;
    updated_at: string;
  };

  return {
    currentPuzzleId: row.current_puzzle_id,
    startedAt: row.started_at,
    currentPuzzleStartedAt:
      row.current_puzzle_started_at ?? row.started_at,
    completed: row.completed === 1,
    updatedAt: row.updated_at,
  };
}
function parseSubmission(row: {
  id: string;
  puzzle_id: string;
  answer_json: string;
  status: Submission["status"];
  submitted_at: string;
  judged_at: string | null;
}): Submission {
  return {
    id: row.id,
    puzzleId: row.puzzle_id,
    answer: JSON.parse(row.answer_json) as AnswerPayload,
    status: row.status,
    submittedAt: row.submitted_at,
    judgedAt: row.judged_at,
  };
}

function getSubmission(id: string): Submission | undefined {
  const row = db.prepare("SELECT * FROM submissions WHERE id = ?").get(id) as
    | {
        id: string;
        puzzle_id: string;
        answer_json: string;
        status: Submission["status"];
        submitted_at: string;
        judged_at: string | null;
      }
    | undefined;
  return row ? parseSubmission(row) : undefined;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, serverTime: new Date().toISOString() });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, methods: ["GET", "POST"] },
  transports: ["websocket", "polling"],
});

io.use((socket, next) => {
  const suppliedToken = socket.handshake.auth?.adminToken;
  const isAdmin = Boolean(ADMIN_TOKEN && suppliedToken === ADMIN_TOKEN);
  // 토큰을 제시한 연결이 잘못된 토큰을 사용하면 관리자 접속을 거부합니다.
  if (suppliedToken !== undefined && !isAdmin) {
    next(new Error("관리자 인증에 실패했습니다."));
    return;
  }
  socket.data.isAdmin = isAdmin;
  next();
});

io.on("connection", (socket) => {
  const isAdmin = socket.data.isAdmin === true;
  socket.emit("game:state", readGameState());

  if (isAdmin) {
    socket.join("admins");
    const rows = db.prepare("SELECT * FROM submissions ORDER BY submitted_at DESC").all() as Array<{
      id: string;
      puzzle_id: string;
      answer_json: string;
      status: Submission["status"];
      submitted_at: string;
      judged_at: string | null;
    }>;
    socket.emit("submission:list", rows.map(parseSubmission));
  }

  socket.on("answer:submit", (payload: unknown, ack?: (response: unknown) => void) => {
    if (isAdmin) {
      ack?.({ success: false, message: "관리자 연결에서는 답안을 제출할 수 없습니다." });
      return;
    }

    const body = payload as { puzzleId?: unknown; answer?: unknown } | null;
    const puzzleId = body?.puzzleId;
    const answer = body?.answer as Partial<AnswerPayload> | undefined;

    if (
      typeof puzzleId !== "string" ||
      typeof answer?.text !== "string" ||
      !answer.text.trim() ||
      answer.text.length > 10000
    ) {
      ack?.({ success: false, message: "답안을 확인해 주세요." });
      return;
    }

    const game = readGameState();
    if (game.completed || puzzleId !== game.currentPuzzleId) {
      ack?.({ success: false, message: "현재 제출할 수 있는 문제가 아닙니다." });
      return;
    }

    const submission: Submission = {
      id: randomUUID(),
      puzzleId,
      answer: answer as AnswerPayload,
      status: "pending",
      submittedAt: new Date().toISOString(),
      judgedAt: null,
    };

    db.prepare(`
      INSERT INTO submissions (id, puzzle_id, answer_json, status, submitted_at, judged_at)
      VALUES (?, ?, ?, 'pending', ?, NULL)
    `).run(
      submission.id,
      submission.puzzleId,
      JSON.stringify(submission.answer),
      submission.submittedAt,
    );

    io.to("admins").emit("answer:new", submission);
    ack?.({ success: true, data: { id: submission.id } });
  });

  socket.on("admin:reset", (_payload: unknown, ack?: (response: unknown) => void) => {
    if (!isAdmin) {
      ack?.({ success: false, message: "관리자 권한이 필요합니다." });
      return;
    }

    const availablePuzzles = readPuzzleManifest();
    if (availablePuzzles.length === 0) {
      ack?.({ success: false, message: "src/puzzles/에 Puzzle*.tsx 파일이 없습니다." });
      return;
    }

    const resetAt = new Date().toISOString();
    db.prepare("DELETE FROM submissions").run();
    db.prepare(`
  UPDATE game_state
  SET
    current_puzzle_id = ?,
    started_at = ?,
    current_puzzle_started_at = ?,
    completed = 0,
    updated_at = ?
  WHERE singleton = 1
`).run(
  availablePuzzles[0].id,
  resetAt,
  resetAt,
  resetAt
);

    io.to("admins").emit("submission:list", []);
    io.emit("game:state", readGameState());
    ack?.({ success: true });
  });

  socket.on("admin:judge", (payload: unknown, ack?: (response: unknown) => void) => {
    if (!isAdmin) {
      ack?.({ success: false, message: "관리자 권한이 필요합니다." });
      return;
    }

    const body = payload as { id?: unknown; result?: unknown } | null;
    const id = body?.id;
    const result = body?.result;

    if (typeof id !== "string" || (result !== "correct" && result !== "wrong")) {
      ack?.({ success: false, message: "판정 요청이 올바르지 않습니다." });
      return;
    }

    const target = getSubmission(id);
    if (!target || target.status !== "pending") {
      ack?.({ success: false, message: "이미 판정되었거나 존재하지 않는 제출입니다." });
      return;
    }

    const game = readGameState();
    if (target.puzzleId !== game.currentPuzzleId || game.completed) {
      ack?.({ success: false, message: "현재 문제의 제출이 아닙니다." });
      return;
    }

    const availablePuzzles = result === "correct" ? readPuzzleManifest() : [];
    const currentIndex = result === "correct"
      ? availablePuzzles.findIndex((puzzle) => puzzle.id === game.currentPuzzleId)
      : -1;
    if (result === "correct" && currentIndex < 0) {
      ack?.({ success: false, message: "현재 문제 파일을 찾을 수 없습니다. 게임을 초기화해 주세요." });
      return;
    }
    const nextPuzzle = result === "correct" ? availablePuzzles[currentIndex + 1] : undefined;

    const judgedAt = new Date().toISOString();
    db.prepare(`
      UPDATE submissions SET status = ?, judged_at = ?
      WHERE id = ? AND status = 'pending'
    `).run(result, judgedAt, id);

    const updatedSubmission = getSubmission(id)!;
    io.to("admins").emit("submission:updated", updatedSubmission);

    if (result === "correct") {

      // 같은 문제에 남아 있는 대기 제출은 다음 문제로 넘어갈 때 종료 처리합니다.
      const closePending = db.prepare(`
        UPDATE submissions SET status = 'closed', judged_at = ?
        WHERE puzzle_id = ? AND status = 'pending'
      `);
      closePending.run(judgedAt, game.currentPuzzleId);

      if (nextPuzzle) {
  db.prepare(`
    UPDATE game_state
    SET
      current_puzzle_id = ?,
      current_puzzle_started_at = ?,
      updated_at = ?
    WHERE singleton = 1
  `).run(
    nextPuzzle.id,
    judgedAt,
    judgedAt
  );
}else {
        // 마지막 문제에서는 참가자 화면을 그대로 두고 서버 상태만 완료로 기록합니다.
        db.prepare(`
          UPDATE game_state SET completed = 1, updated_at = ?
          WHERE singleton = 1
        `).run(judgedAt);
      }

      // 관리자 화면 목록도 종료 처리된 제출 상태를 동기화합니다.
      const closedRows = db.prepare(`
        SELECT * FROM submissions
        WHERE puzzle_id = ? AND status = 'closed'
      `).all(game.currentPuzzleId) as Array<{
        id: string;
        puzzle_id: string;
        answer_json: string;
        status: Submission["status"];
        submitted_at: string;
        judged_at: string | null;
      }>;
      for (const row of closedRows) {
        io.to("admins").emit("submission:updated", parseSubmission(row));
      }

      io.emit("game:state", readGameState());
    }

    ack?.({ success: true });
  });
});

// 프로덕션 빌드에서는 Express가 Vite의 정적 파일도 제공합니다.
const distDirectory = path.resolve(process.cwd(), "dist");
if (existsSync(path.join(distDirectory, "index.html"))) {
  app.use(express.static(distDirectory));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distDirectory, "index.html"));
  });
}

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Escape Room server: http://0.0.0.0:${PORT}`);
  console.log(`Current puzzle: ${readGameState().currentPuzzleId}`);
  console.log(`Discovered puzzles: ${readPuzzleManifest().map((puzzle) => puzzle.fileName).join(", ")}`);
});

function shutdown() {
  httpServer.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
