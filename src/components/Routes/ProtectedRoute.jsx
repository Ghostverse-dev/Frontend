import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AppContext } from "../../context/AppContext";
import LoadingScreen from "../LoadingScreen";

const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useContext(AppContext);

  // Show loading state while checking authentication
  if (loading) {
    return <LoadingScreen text="Loading..." />;
  }

  // If not authenticated, redirect to signin
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  // If authenticated, render the protected route
  return <Outlet />;
};

export default ProtectedRoute;