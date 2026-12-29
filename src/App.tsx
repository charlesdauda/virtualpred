import { Route, Routes } from "react-router-dom";
import Ticker from "./components/Ticker";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import HowItWorks from "./components/HowItWorks";
import Leaderboard from "./components/Leaderboard";
import CallToAction from "./components/CallToAction";
import Footer from "./components/Footer";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";

function LandingPage() {
  return (
    <>
      <div className="sticky top-0 z-50">
        <Ticker />
        <Navbar />
      </div>
      <main>
        <Hero />
        <HowItWorks />
        <Leaderboard />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
    </Routes>
  );
}