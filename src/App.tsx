import { NavLink, Route, Routes } from "react-router-dom";
import TodayScreen from "./modules/execution/TodayScreen";
import TaskReportScreen from "./modules/execution/TaskReportScreen";
import DailyReportScreen from "./modules/execution/DailyReportScreen";
import ProcessBoard from "./modules/process/ProcessBoard";
import WorkItemDetail from "./modules/process/WorkItemDetail";
import SettingsScreen from "./modules/admin/SettingsScreen";

const navItems = [
  { to: "/today", label: "Today" },
  { to: "/process", label: "Process Board" },
  { to: "/daily-report", label: "Daily Report" },
  { to: "/settings", label: "Settings" },
];

export default function App() {
  return (
    <div className="app-shell">
      <aside className="side-nav">
        <h1>Nexus</h1>
        <div className="nav-links">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </aside>
      <main className="content">
        <Routes>
          <Route path="/" element={<TodayScreen />} />
          <Route path="/today" element={<TodayScreen />} />
          <Route path="/task/:id" element={<TaskReportScreen />} />
          <Route path="/daily-report" element={<DailyReportScreen />} />
          <Route path="/process" element={<ProcessBoard />} />
          <Route path="/workitem/:id" element={<WorkItemDetail />} />
          <Route path="/settings" element={<SettingsScreen />} />
        </Routes>
      </main>
    </div>
  );
}
