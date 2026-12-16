import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";

// The public booking page lives at /book. Everything else is the staff app.
// Each side loads its own stylesheet, so the two never clash.
const route = window.location.pathname.replace(/\/+$/, "");
const isBooking = route === "/book";
const isPasswordReset = route === "/reset-password";
const Booking = lazy(() => import("./pages/Booking.jsx"));
const PasswordReset = lazy(() => import("./pages/PasswordReset.jsx"));
const StaffApp = lazy(() => import("./StaffApp.jsx"));
const Entry = isBooking ? Booking : isPasswordReset ? PasswordReset : StaffApp;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={<div className="splash">Loading…</div>}>
      <Entry />
    </Suspense>
  </React.StrictMode>
);
