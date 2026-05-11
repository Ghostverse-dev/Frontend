import { useState, useEffect } from "react";
import "./index.css";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { initMetaPixel, trackPageView } from "./utils/metaPixel";
import { TourProvider } from "./context/TourContext";
import api from "./services/axiosInstance";
import CookieConsent from "./components/common/CookieConsent";
import useSecurity from "./hooks/useSecurity";

// Track site visit on every app load (silent, no auth needed)
const trackVisit = () => {
  api.post("/api/v1/track/visit").catch(() => {});
};

// Components
import Homee from "./components/Home/Homee";
import SignUp from "./components/Home/SignUp";
import SignIn from "./components/Home/SignIn";
import Sidebar from "./components/pages/SideBar";
import Dashboard from "./components/pages/Dashboard";
import GenerateStory from "./components/GenerateStory";
import FlipBook from "./components/pages/FlipBook";
import FlipBookMockUp from "./components/pages/FlipBookMockUp.jsx";
import SharedBook from "./components/pages/SharedBook.jsx";
import CharacterDump from "./components/pages/CharacterDump";
import DataDump from "./components/pages/DataDump";
import Profile from "./components/pages/Profile";
import Stories from "./components/pages/Stories";
import OrderHistory from "./components/pages/OrderHistory";
import VerifyEmail from "./components/pages/VerifyEmail";
import QuestionerPage from "./components/pages/QuestionerPage";
import TemplateSelection from "./components/pages/TemplateSelection";
import TitleGeneratorPage from "./components/pages/TitleGeneratorPage";
import StoryPreview from "./components/pages/StoryPreview";
import GeneratorPage from "./components/pages/GeneratorPage";
import SubscriptionPlansPage from "./components/plans/SubscriptionPlansPage.jsx";
import DigitalCopy from "./components/plans/digitalcopy.jsx";
import PrivacyPolicy from "./components/Home/PrivacyPolicy.jsx";
import TermsConditions from "./components/Home/TermsandCondition.jsx";
import CartPage from "./components/Cart/CartPage.jsx";
import AddToCartPage from "./components/Cart/AddToCartPage.jsx";
import Checkout from "./components/pages/Checkout.jsx";
import ForgotPassword from "./components/Home/ForgotPassword.jsx";
import ResetPassword from "./components/Home/ResetPassword.jsx";


// Route guards
import ProtectedRoute from "./components/Routes/ProtectedRoute";
import PublicRoute from "./components/Routes/PublicRoute";

const ProtectedLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarShown, setSidebarShown] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    window.updateSidebarState = (v) => setSidebarShown(v);
  }, []);

  // Remove initial load flag after first render to enable transitions
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <TourProvider>
      <div className="min-h-screen bg-black">
        <Sidebar
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          sidebarShown={sidebarShown}
          setSidebarShown={setSidebarShown}
          isInitialLoad={isInitialLoad}
        />

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
        />
      )}

      <main
        className={`min-h-screen ${isInitialLoad ? '' : 'transition-all duration-300'} ${
          sidebarShown ? "pl-56 sm:pl-60 md:pl-64" : "pl-0 md:pl-16"
        } ${sidebarOpen ? "blur-sm md:blur-0" : ""} pt-14 md:pt-0`}>
        <Outlet />
      </main>

      </div>
    </TourProvider>
  );
};

const App = () => {
  const location = useLocation();
  useSecurity();

  // Track visit once on app load + initialize Meta Pixel
  useEffect(() => {
    trackVisit();
    initMetaPixel();
  }, []);

  // Fire Meta Pixel PageView on every route change
  useEffect(() => {
    trackPageView();
  }, [location.pathname]);

  return (
    <>
      <CookieConsent />
      <Routes>
        {/* Public routes */}
        <Route element={<PublicRoute />}>
        <Route path="/" element={<Homee />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/verify-email/" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />\
        <Route path="/reset-password/:token" element={<ResetPassword />} />
          {/* Legal Pages - PUBLIC ROUTES */}
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-conditions" element={<TermsConditions />} />
      </Route>

        {/* Shared book - accessible by anyone (logged in or not) */}
        <Route path="/sharedbook/:storyId" element={<SharedBook />} />

        {/* Protected / private routes */}
        <Route element={<ProtectedRoute />}>
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/generatestory" element={<GenerateStory />} />
          <Route path="/generatestory/:storyId" element={<GenerateStory />} />
          <Route path="/templateselection/:storyId" element={<TemplateSelection />} />
          <Route path="/storypreview/:storyId" element={<StoryPreview />} />
          <Route path="/flipbook/:storyId" element={<FlipBook />} />
          <Route path="/flipbook-mockup/:storyId" element={<FlipBookMockUp />} />
          <Route path="/characterdump" element={<CharacterDump />} />
          <Route path="/datadump" element={<DataDump />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/orderhistory" element={<OrderHistory />} />
          <Route path="/questioner/:storyId" element={<QuestionerPage />} />
          <Route path="/titlegenerator/:storyId" element={<TitleGeneratorPage />} />
          <Route path="/generatorPage/:storyId" element={<GeneratorPage />} />
          <Route path="/plans" element={<SubscriptionPlansPage mode="initial" />} />
          <Route path="/plans/all" element={<SubscriptionPlansPage mode="all" />} />
          <Route path="/plans/upgrade" element={<SubscriptionPlansPage mode="upgrade" />} />
          <Route path="/digital-copy/:storyId" element={<DigitalCopy />} />

          <Route path="/cart" element={<CartPage />} />
          <Route path="/add-to-cart/:storyId" element={<AddToCartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/:storyId" element={<Checkout />} />




          <Route path="*" element={<Navigate to="/generatestory" replace />} />
        </Route>
        </Route>
      </Routes>
    </>
  );
};

export default App;
