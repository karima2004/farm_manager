import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./navbar/navbar";
import Parcelle from "./pages/Parcelle";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
// import Login from './pages/Login';
function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/parcelle" element={<Parcelle />} />
        <Route path="/login" element={<Login />} />
        {/* <Route path="/login" element={<Login/>} /> */}
      </Routes>
    </>
  );
}

export default App;