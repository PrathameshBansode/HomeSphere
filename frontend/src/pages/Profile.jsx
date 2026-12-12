import React, { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const { user, loading, logout, authFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [statusBanner, setStatusBanner] = useState(location.state?.bookingSuccess || "");

  useEffect(() => {
    if (!user) return;
    let active = true;

    authFetch("/api/bookings/my")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setBookings(data);
        }
      })
      .catch((err) => console.error("Failed to fetch bookings:", err))
      .finally(() => {
        if (active) setBookingsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, authFetch]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      const response = await authFetch(`/api/bookings/${bookingId}/cancel`, {
        method: "PATCH",
      });
      if (response.ok) {
        const updated = await response.json();
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
        setStatusBanner(`Booking #${bookingId} has been cancelled.`);
      }
    } catch (err) {
      console.error("Failed to cancel booking:", err);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {statusBanner && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-medium flex justify-between items-center">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner("")}
              className="text-emerald-600 hover:text-emerald-900 font-bold ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* Account Card */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-8">
          <div className="flex items-center gap-4 pb-6 border-b border-gray-100">
            <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-bold">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
          </div>

          <div className="py-6 space-y-4 text-sm">
            <div className="flex justify-between py-2 border-b border-gray-50">
              <span className="text-gray-500">Account Role</span>
              <span className="font-semibold text-gray-900 uppercase">{user.role}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-50">
              <span className="text-gray-500">Sign-In Method</span>
              <span className="font-semibold text-gray-900">{user.provider}</span>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <Link
              to="/services"
              className="flex-1 text-center bg-blue-600 text-white font-medium py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Services
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-5 py-2.5 border border-red-200 text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Bookings History Card */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">My Bookings</h2>
            <Link to="/checkout" className="text-sm font-semibold text-blue-600 hover:underline">
              + Book New Service
            </Link>
          </div>

          {bookingsLoading ? (
            <p className="text-sm text-gray-500">Loading your bookings...</p>
          ) : bookings.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <p className="text-gray-600 font-medium mb-2">No bookings yet</p>
              <p className="text-xs text-gray-400 mb-4">
                Book a home cleaning, salon, or repair service to see it here.
              </p>
              <Link
                to="/services"
                className="inline-block bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Explore Services
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="p-5 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2.5 mb-1">
                      <span className="font-bold text-gray-900">{booking.serviceTitle}</span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          booking.status === "CONFIRMED"
                            ? "bg-emerald-100 text-emerald-700"
                            : booking.status === "CANCELLED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {booking.bookingDate} • {booking.timeSlot} • {booking.city}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{booking.address}</p>
                  </div>

                  <div className="flex sm:flex-col items-end justify-between gap-2">
                    <span className="text-lg font-extrabold text-gray-900">₹{booking.totalAmount}</span>
                    {booking.status === "CONFIRMED" && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancelBooking(booking.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-800 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;