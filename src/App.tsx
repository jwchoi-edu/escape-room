import PlayerPage from "./pages/PlayerPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  const isAdmin = window.location.pathname.replace(/\/$/, "") === "/admin";
  return isAdmin ? <AdminPage /> : <PlayerPage />;
}
