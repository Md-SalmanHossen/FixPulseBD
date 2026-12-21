import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router";
import { AppLayout } from "./layouts/AppLayout";
import type { Role } from "./lib/api/types";
import { useAuth } from "./lib/auth";
import { ROLE_HOME } from "./lib/format";

import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import NotFound from "./pages/public/NotFound";

import MyRepairs from "./pages/customer/MyRepairs";
import NewBooking from "./pages/customer/NewBooking";
import Assistant from "./pages/shared/Assistant";
import BookingDetailPage from "./pages/shared/BookingDetail";
import Invoices from "./pages/shared/Invoices";
import Profile from "./pages/shared/Profile";

import Jobs from "./pages/technician/Jobs";
import Pickups from "./pages/staff/Pickups";
import Deliveries from "./pages/staff/Deliveries";

import Overview from "./pages/admin/Overview";
import AdminBookings from "./pages/admin/Bookings";
import UsersPage from "./pages/admin/Users";
import ReviewsPage from "./pages/admin/Reviews";
import CategoriesPage from "./pages/admin/Categories";

function Only({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  return roles.includes(user.role) ? <>{children}</> : <Navigate to={ROLE_HOME[user.role]} replace />;
}

function AppHome() {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role] : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/app" element={<AppLayout />}>
        <Route index element={<AppHome />} />
        <Route path="bookings/:id" element={<BookingDetailPage />} />
        <Route path="profile" element={<Profile />} />
        <Route path="invoices" element={<Only roles={["CUSTOMER", "ADMIN"]}><Invoices /></Only>} />
        <Route path="assistant" element={<Only roles={["CUSTOMER", "TECHNICIAN"]}><Assistant /></Only>} />

        <Route path="repairs" element={<Only roles={["CUSTOMER"]}><MyRepairs /></Only>} />
        <Route path="repairs/new" element={<Only roles={["CUSTOMER"]}><NewBooking /></Only>} />

        <Route path="jobs" element={<Only roles={["TECHNICIAN"]}><Jobs /></Only>} />

        <Route path="pickups" element={<Only roles={["STAFF"]}><Pickups /></Only>} />
        <Route path="deliveries" element={<Only roles={["STAFF"]}><Deliveries /></Only>} />

        <Route path="overview" element={<Only roles={["ADMIN"]}><Overview /></Only>} />
        <Route path="bookings" element={<Only roles={["ADMIN"]}><AdminBookings /></Only>} />
        <Route path="users" element={<Only roles={["ADMIN"]}><UsersPage /></Only>} />
        <Route path="reviews" element={<Only roles={["ADMIN"]}><ReviewsPage /></Only>} />
        <Route path="categories" element={<Only roles={["ADMIN"]}><CategoriesPage /></Only>} />
        <Route path="*" element={<NotFound inApp />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
