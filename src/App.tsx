import { Route, Routes } from "react-router-dom";
import IdleSessionManager from "./components/IdleSessionManager";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminResetPassword from "./pages/AdminResetPassword";
import Checkout from "./pages/Checkout";
import Dashboard from "./pages/Dashboard";
import Efootball from "./pages/Efootball";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import InstantVirtual from "./pages/InstantVirtual";
import Packages from "./pages/Packages";
import ResetPassword from "./pages/ResetPassword";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";

export default function App() {
  return (
    <>
      <IdleSessionManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/games/instant-virtual" element={<InstantVirtual />} />
        <Route path="/games/efootball" element={<Efootball />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/checkout/:paymentId" element={<Checkout />} />

        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/reset-password"
          element={<AdminResetPassword />}
        />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </>
  );
}