import { createBrowserRouter, Navigate } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { WorkersPage } from "../pages/WorkersPage";
import { CustomersPage } from "../pages/CustomersPage";
import { CustomerDetailsPage } from "../pages/CustomerDetailsPage";
import { RepairOrdersPage } from "../pages/RepairOrdersPage";
import { CreateRepairOrderPage } from "../pages/CreateRepairOrderPage";
import { RepairOrderDetailsPage } from "../pages/RepairOrderDetailsPage";
import { PrintersPage } from "../pages/PrintersPage";
import { PrinterDetailsPage } from "../pages/PrinterDetailsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { InvoicesPage } from "../pages/InvoicesPage";
import { InvoiceDetailsPage } from "../pages/InvoiceDetailsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { UnauthorizedPage } from "../pages/UnauthorizedPage";
import { ChangePasswordRequiredPage } from "../pages/ChangePasswordRequiredPage";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { Role } from "../types";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/unauthorized",
    element: <UnauthorizedPage />,
  },
  {
    path: "/change-password",
    element: <ChangePasswordRequiredPage />,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: "dashboard",
            element: <DashboardPage />,
          },
          {
            path: "workers",
            element: (
              <ProtectedRoute allowedRoles={[Role.ADMIN]} />
            ),
            children: [
              {
                index: true,
                element: <WorkersPage />,
              },
            ],
          },
          {
            path: "repair-orders",
            children: [
              {
                index: true,
                element: <RepairOrdersPage />,
              },
              {
                path: "create",
                element: <CreateRepairOrderPage />,
              },
              {
                path: "new",
                element: <Navigate to="/repair-orders/create" replace />,
              },
              {
                path: ":id",
                element: <RepairOrderDetailsPage />,
              },
            ],
          },
          {
            path: "printers",
            children: [
              {
                index: true,
                element: <PrintersPage />,
              },
              {
                path: ":id",
                element: <PrinterDetailsPage />,
              },
            ],
          },
          {
            path: "customers",
            children: [
              {
                index: true,
                element: <CustomersPage />,
              },
              {
                path: ":id",
                element: <CustomerDetailsPage />,
              },
            ],
          },
          {
            path: "invoices",
            children: [
              { index: true, element: <InvoicesPage /> },
              { path: ":id", element: <InvoiceDetailsPage /> },
            ],
          },
          {
            path: "settings",
            element: <SettingsPage />,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
