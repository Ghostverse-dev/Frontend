import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AppContext } from "../../context/AppContext";
import LoadingScreen from "../LoadingScreen";

const PublicRoute = () => {
  const { isAuthenticated, loading } = useContext(AppContext);

  // Show loading state while checking authentication
  if (loading) {
    return <LoadingScreen text="Loading..." />;
  }

  // If authenticated, redirect to dashboard
  if (isAuthenticated) {
    return <Navigate to="/generatestory" replace />;
  }

  // If not authenticated, render the public route
  return <Outlet />;
};

export default PublicRoute;