import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

const TIME_SLOTS = ["10:00 AM", "12:00 PM", "03:00 PM", "06:00 PM"];
const CITIES = ["Pune", "Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata"];

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

function Checkout() {
  const { user, loading, authFetch } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const passedService = location.state?.service || null;
  const passedServiceId = passedService?.id || location.state?.serviceId || null;

  const [services, setServices] = useState(passedService ? [passedService] : []);
  const [selectedServiceId, setSelectedServiceId] = useState(passedServiceId ? String(passedServiceId) : "");
  const [bookingDate, setBookingDate] = useState(location.state?.date || getTomorrowIso());
  const [timeSlot, setTimeSlot] = useState(location.state?.time || "10:00 AM");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("Pune");
  const [paymentMethod, setPaymentMethod] = useState("upi");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user?.name && !fullName) {
      setFullName(user.name);
    }
  }, [user, fullName]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/services`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setServices(data);
        setSelectedServiceId((prev) => prev || String(data[0].id));
      })
      .catch((err) => console.error("Failed to load services:", err));

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <p className="text-stone-600 font-medium">Loading checkout...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: "/checkout" }} replace />;
  }

  const selectedService =
    services.find((s) => String(s.id) === String(selectedServiceId)) || passedService || services[0];

  const basePrice = Number(selectedService?.price || 499);
  const todayIso = new Date().toISOString().split("T")[0];

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!selectedService?.id) {
      setErrorMsg("Please select a valid service.");
      return;
    }
    if (!bookingDate) {
      setErrorMsg("Please select a preferred service date.");
      return;
    }
    if (!streetAddress.trim()) {
      setErrorMsg("Please enter your house/flat number and building address.");
      return;
    }

    const formattedAddress = [
      streetAddress.trim(),
      landmark.trim() ? `Near ${landmark.trim()}` : "",
      phone.trim() ? `(Contact: ${phone.trim()})` : "",
    ]
      .filter(Boolean)
      .join(", ");

    setSubmitting(true);

    try {
      const response = await authFetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serviceId: Number(selectedService.id),
          bookingDate,
          timeSlot,
          address: formattedAddress,
          city,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        navigate("/profile", {
          state: {
            bookingSuccess: `Booking #${data.id} confirmed for ${data.serviceTitle} on ${data.bookingDate} at ${data.timeSlot}!`,
          },
        });
      } else {
        setErrorMsg(data.message || "Could not complete booking. Please try again.");
      }
    } catch (err) {
      console.error("Booking error:", err);
      setErrorMsg("Network error while placing booking. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-stone-50 min-h-screen pb-24 font-sans">
      {/* Header */}
      <div className="bg-white border-b border-stone-200 py-6 px-4 md:px-10 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <Link
            to={selectedService?.id ? `/services/${selectedService.id}` : "/services"}
            className="text-stone-400 hover:text-teal-950 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-2xl font-extrabold text-teal-950 tracking-tight">Checkout</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-10 mt-10">
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-10">
          {/* LEFT COLUMN: Forms & Selection */}
          <div className="lg:w-2/3 space-y-8">
            {/* 1. Schedule Section */}
            <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm">
              <h2 className="text-xl font-bold text-teal-950 mb-6 flex items-center gap-3">
                <span className="bg-teal-50 text-teal-600 w-8 h-8 rounded-full flex items-center justify-center text-sm">1</span>
                Schedule Slot
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-stone-600 mb-2">Service Date</label>
                  <input
                    type="date"
                    min={todayIso}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-600 mb-2">Time Slot</label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Address Section */}
            <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm">
              <h2 className="text-xl font-bold text-teal-950 mb-6 flex items-center gap-3">
                <span className="bg-teal-50 text-teal-600 w-8 h-8 rounded-full flex items-center justify-center text-sm">2</span>
                Service Address
              </h2>

              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-stone-600 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Prathamesh Bansode"
                      className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-stone-600 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-600 mb-2">House/Flat No., Building Name *</label>
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="e.g. Flat 402, Skyview Residency, Bibwewadi"
                    className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-stone-600 mb-2">Landmark</label>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near City Mall"
                      className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-stone-600 mb-2">City</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Payment Method Section */}
            <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm">
              <h2 className="text-xl font-bold text-teal-950 mb-6 flex items-center gap-3">
                <span className="bg-teal-50 text-teal-600 w-8 h-8 rounded-full flex items-center justify-center text-sm">3</span>
                Payment Method
              </h2>

              <div className="space-y-4">
                <label className={`flex items-center justify-between p-5 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "upi" ? "border-emerald-500 bg-emerald-50/50" : "border-stone-100 hover:border-stone-200"}`}>
                  <div className="flex items-center gap-4">
                    <input type="radio" name="payment" checked={paymentMethod === "upi"} onChange={() => setPaymentMethod("upi")} className="sr-only" />
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === "upi" ? "border-emerald-500" : "border-stone-300"}`}>
                      {paymentMethod === "upi" && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></div>}
                    </div>
                    <div>
                      <h3 className="font-bold text-teal-950">UPI (GPay, PhonePe, Paytm)</h3>
                      <p className="text-sm text-stone-500">Pay instantly via your UPI app</p>
                    </div>
                  </div>
                  <div className="text-2xl">📱</div>
                </label>

                <label className={`flex items-center justify-between p-5 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "card" ? "border-emerald-500 bg-emerald-50/50" : "border-stone-100 hover:border-stone-200"}`}>
                  <div className="flex items-center gap-4">
                    <input type="radio" name="payment" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="sr-only" />
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === "card" ? "border-emerald-500" : "border-stone-300"}`}>
                      {paymentMethod === "card" && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></div>}
                    </div>
                    <div>
                      <h3 className="font-bold text-teal-950">Credit / Debit Card</h3>
                      <p className="text-sm text-stone-500">Visa, Mastercard, RuPay</p>
                    </div>
                  </div>
                  <div className="text-2xl">💳</div>
                </label>

                <label className={`flex items-center justify-between p-5 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "cod" ? "border-emerald-500 bg-emerald-50/50" : "border-stone-100 hover:border-stone-200"}`}>
                  <div className="flex items-center gap-4">
                    <input type="radio" name="payment" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="sr-only" />
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === "cod" ? "border-emerald-500" : "border-stone-300"}`}>
                      {paymentMethod === "cod" && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></div>}
                    </div>
                    <div>
                      <h3 className="font-bold text-teal-950">Pay After Service</h3>
                      <p className="text-sm text-stone-500">Pay with cash or online after work is done</p>
                    </div>
                  </div>
                  <div className="text-2xl">💵</div>
                </label>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Order Summary */}
          <div className="lg:w-1/3">
            <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-xl sticky top-28">
              <h2 className="text-xl font-bold text-teal-950 mb-6">Booking Summary</h2>

              {/* Service Selector */}
              {services.length > 0 && (
                <div className="mb-5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
                    Selected Service
                  </label>
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-sm font-semibold text-teal-950 outline-none focus:border-emerald-500"
                  >
                    {services.map((srv) => (
                      <option key={srv.id} value={srv.id}>
                        {srv.title} — ₹{srv.price}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Service Details Snippet */}
              <div className="flex gap-4 items-start mb-6 pb-6 border-b border-stone-100">
                <div className="w-16 h-16 bg-stone-100 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                  {selectedService?.icon || "🛠️"}
                </div>
                <div>
                  <h3 className="font-bold text-teal-950 leading-tight mb-1">
                    {selectedService?.title || "Home Service"}
                  </h3>
                  <p className="text-sm text-stone-500">
                    {bookingDate} at {timeSlot}
                  </p>
                  <p className="text-xs text-emerald-700 font-medium mt-1">{city}</p>
                </div>
              </div>

              {/* Bill Breakdown */}
              <div className="space-y-4 mb-6 pb-6 border-b border-stone-100">
                <div className="flex justify-between text-stone-600">
                  <span>Service Charge</span>
                  <span className="font-medium text-teal-950">₹{basePrice}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>Taxes & Convenience Fee</span>
                  <span className="font-medium">Included</span>
                </div>
              </div>

              {/* Final Total */}
              <div className="flex justify-between items-end mb-8">
                <span className="font-bold text-teal-950 text-lg">Total to Pay</span>
                <span className="font-black text-teal-950 text-3xl">₹{basePrice}</span>
              </div>

              {/* Trust Badge */}
              <div className="bg-stone-50 p-4 rounded-xl mb-6 flex items-start gap-3 border border-stone-100">
                <span className="text-xl">🛡️</span>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Your booking is backed by HomeSphere Protection. Reschedule or cancel anytime from your profile.
                </p>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20 disabled:bg-stone-400 disabled:cursor-not-allowed"
              >
                {submitting ? "Confirming Booking..." : "Confirm Booking"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;