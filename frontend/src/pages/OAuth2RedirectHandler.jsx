import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function OAuth2RedirectHandler() {
  const { refreshSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    refreshSession().then((token) => {
      navigate(token ? "/" : "/login", { replace: true });
    });
  }, [refreshSession, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-600 text-lg">Completing Google sign-in...</p>
    </div>
  );
}