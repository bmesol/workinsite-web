import { Navigate, Outlet } from "react-router-dom";
import { AuthHelper } from "@/shared/features/auth/helpers/AuthHelper";
import { ROLE_IDS } from "@/shared/features/rolesandrights/DTOs/DTOs";

const SuperAdminRoute = () => {
  const profile = AuthHelper.getUserProfile();
  if (profile?.role?.id !== ROLE_IDS.SUPER_ADMIN) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
};

export { SuperAdminRoute };
