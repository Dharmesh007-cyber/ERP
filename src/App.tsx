import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/layout/AppShell";
import { EmptyState } from "./components/shared/EmptyState";
import { PageHeader } from "./components/shared/PageHeader";
import { appRoutes, isRoleAllowed, type AppRoute } from "./config/routes";
import { roleMeta } from "./config/roles";
import { useDemoStore } from "./store/demo-store";
import { ApprovalsPage } from "./pages/ApprovalsPage";
import { AcknowledgementBuilderPage } from "./pages/AcknowledgementBuilderPage";
import { AcknowledgementDetailPage } from "./pages/AcknowledgementDetailPage";
import { AcknowledgementsPage } from "./pages/AcknowledgementsPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminUserBuilderPage } from "./pages/AdminUserBuilderPage";
import { ArchiveItemDetailPage } from "./pages/ArchiveItemDetailPage";
import { ArchivePage } from "./pages/ArchivePage";
import { ApprovalRuleBuilderPage } from "./pages/ApprovalRuleBuilderPage";
import { CommercialInvoiceDetailPage, CommercialInvoicesPage } from "./pages/CommercialInvoicePages";
import { CustomerDetailPage } from "./pages/CustomerDetailPage";
import { CustomerBuilderPage } from "./pages/CustomerBuilderPage";
import { CustomersPage } from "./pages/CustomersPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { FulfilmentQueuePage } from "./pages/FulfilmentQueuePage";
import { FulfilmentWorkspacePage } from "./pages/FulfilmentWorkspacePage";
import { LCBuilderPage } from "./pages/LCBuilderPage";
import { LCDetailPage } from "./pages/LCDetailPage";
import { LCPage } from "./pages/LCPage";
import { LeadDetailPage } from "./pages/LeadDetailPage";
import { LeadsPage } from "./pages/LeadsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OrderBuilderPage } from "./pages/OrderBuilderPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { DocumentationAuditPage, FinanceAuditPage, SalesAuditPage } from "./pages/AuditPages";
import { PaymentDetailPage } from "./pages/PaymentDetailPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { PaymentBuilderPage } from "./pages/PaymentBuilderPage";
import { PIBuilderPage } from "./pages/PIBuilderPage";
import { PIDetailPage } from "./pages/PIDetailPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { PricingRulesPage } from "./pages/PricingRulesPage";
import { PricingRuleBuilderPage } from "./pages/PricingRuleBuilderPage";
import { ProformaInvoicesPage } from "./pages/ProformaInvoicesPage";
import { ProductCatalogPage } from "./pages/ProductCatalogPage";
import { ProductBuilderPage } from "./pages/ProductBuilderPage";
import { QuoteBuilderPage } from "./pages/QuoteBuilderPage";
import { QuoteDetailPage } from "./pages/QuoteDetailPage";
import { QuotesPage } from "./pages/QuotesPage";
import {
  EnquiryRejectionsReportPage,
  EnquiryReportPage,
  EnquiryTrendReportPage,
  VesselReportPage,
} from "./pages/ReportParityPages";
import { ReportsPage } from "./pages/ReportsPage";
import { ShipmentBuilderPage } from "./pages/ShipmentBuilderPage";
import { ShipmentDetailPage } from "./pages/ShipmentDetailPage";
import { ShipmentDocumentPackPage } from "./pages/ShipmentDocumentPackPage";
import { ShipmentsPage } from "./pages/ShipmentsPage";
import { CustomerSalesHistoryPage } from "./pages/CustomerSalesHistoryPage";
import { VendorPOBuilderPage, VendorPODetailPage, VendorPOPage } from "./pages/VendorPOPages";
import {
  VendorPaymentBuilderPage,
  VendorPaymentDetailPage,
  VendorPaymentsPage,
} from "./pages/VendorPaymentPages";
import { VesselTrackerPage } from "./pages/VesselTrackerPage";
import { WorkflowPage } from "./pages/WorkflowPage";

function AccessDeniedPage({ route }: { route: AppRoute }) {
  const currentRole = useDemoStore((state) => state.currentRole);
  return (
    <div className="space-y-5">
      <PageHeader
        title={`Restricted: ${route.title}`}
        subtitle="This route exists, but is not available for the selected demo role."
      />
      <EmptyState
        title="Role access restricted"
        description={`Current role: ${roleMeta[currentRole].label}. Switch role in the top bar to access this workspace.`}
      />
    </div>
  );
}

function RouteGate({ route }: { route: AppRoute }) {
  const currentRole = useDemoStore((state) => state.currentRole);

  if (!isRoleAllowed(route, currentRole)) {
    return <AccessDeniedPage route={route} />;
  }

  if (route.path === "/dashboard") {
    return <DashboardPage />;
  }

  if (route.path === "/approvals") {
    return <ApprovalsPage />;
  }

  if (route.path === "/workflow") {
    return <WorkflowPage />;
  }

  if (route.path === "/crm/customers") {
    return <CustomersPage />;
  }

  if (route.path === "/crm/customers/new") {
    return <CustomerBuilderPage />;
  }

  if (route.path === "/crm/customers/:customerId") {
    return <CustomerDetailPage />;
  }

  if (route.path === "/crm/leads") {
    return <LeadsPage />;
  }

  if (route.path === "/crm/leads/:leadId") {
    return <LeadDetailPage />;
  }

  if (route.path === "/products/catalog") {
    return <ProductCatalogPage />;
  }

  if (route.path === "/products/catalog/new") {
    return <ProductBuilderPage />;
  }

  if (route.path === "/products/pricing") {
    return <PricingRulesPage />;
  }

  if (route.path === "/products/pricing/new") {
    return <PricingRuleBuilderPage />;
  }

  if (route.path === "/quotes") {
    return <QuotesPage />;
  }

  if (route.path === "/quotes/new") {
    return <QuoteBuilderPage />;
  }

  if (route.path === "/quotes/:quoteId") {
    return <QuoteDetailPage />;
  }

  if (route.path === "/proforma-invoices") {
    return <ProformaInvoicesPage />;
  }

  if (route.path === "/proforma-invoices/new") {
    return <PIBuilderPage />;
  }

  if (route.path === "/proforma-invoices/:piId") {
    return <PIDetailPage />;
  }

  if (route.path === "/payments") {
    return <PaymentsPage />;
  }

  if (route.path === "/payments/new") {
    return <PaymentBuilderPage />;
  }

  if (route.path === "/payments/:paymentId") {
    return <PaymentDetailPage />;
  }

  if (route.path === "/lc") {
    return <LCPage />;
  }

  if (route.path === "/lc/new") {
    return <LCBuilderPage />;
  }

  if (route.path === "/lc/:lcId") {
    return <LCDetailPage />;
  }

  if (route.path === "/acknowledgements") {
    return <AcknowledgementsPage />;
  }

  if (route.path === "/acknowledgements/new") {
    return <AcknowledgementBuilderPage />;
  }

  if (route.path === "/acknowledgements/:ackId") {
    return <AcknowledgementDetailPage />;
  }

  if (route.path === "/orders") {
    return <OrdersPage />;
  }

  if (route.path === "/orders/new") {
    return <OrderBuilderPage />;
  }

  if (route.path === "/orders/:orderId") {
    return <OrderDetailPage />;
  }

  if (route.path === "/vendor-po") {
    return <VendorPOPage />;
  }

  if (route.path === "/vendor-po/new") {
    return <VendorPOBuilderPage />;
  }

  if (route.path === "/vendor-po/:vendorPoId") {
    return <VendorPODetailPage />;
  }

  if (route.path === "/vendor-payments") {
    return <VendorPaymentsPage />;
  }

  if (route.path === "/vendor-payments/new") {
    return <VendorPaymentBuilderPage />;
  }

  if (route.path === "/vendor-payments/:vendorPaymentId") {
    return <VendorPaymentDetailPage />;
  }

  if (route.path === "/fulfilment") {
    return <FulfilmentQueuePage />;
  }

  if (route.path === "/fulfilment/:orderId") {
    return <FulfilmentWorkspacePage />;
  }

  if (route.path === "/shipments") {
    return <ShipmentsPage />;
  }

  if (route.path === "/shipments/new") {
    return <ShipmentBuilderPage />;
  }

  if (route.path === "/shipments/:shipmentId") {
    return <ShipmentDetailPage />;
  }

  if (route.path === "/vessel-tracker") {
    return <VesselTrackerPage />;
  }

  if (route.path === "/documents") {
    return <DocumentsPage />;
  }

  if (route.path === "/documents/:shipmentId") {
    return <ShipmentDocumentPackPage />;
  }

  if (route.path === "/commercial-invoices") {
    return <CommercialInvoicesPage />;
  }

  if (route.path === "/commercial-invoices/:invoiceId") {
    return <CommercialInvoiceDetailPage />;
  }

  if (route.path === "/archive") {
    return <ArchivePage />;
  }

  if (route.path === "/archive/:itemId") {
    return <ArchiveItemDetailPage />;
  }

  if (route.path === "/audit/sales") {
    return <SalesAuditPage />;
  }

  if (route.path === "/audit/finance") {
    return <FinanceAuditPage />;
  }

  if (route.path === "/audit/documentation") {
    return <DocumentationAuditPage />;
  }

  if (route.path === "/reports") {
    return <ReportsPage />;
  }

  if (route.path === "/reports/customer-history") {
    return <CustomerSalesHistoryPage />;
  }

  if (route.path === "/reports/enquiries") {
    return <EnquiryReportPage />;
  }

  if (route.path === "/reports/vessels") {
    return <VesselReportPage />;
  }

  if (route.path === "/reports/enquiry-rejections") {
    return <EnquiryRejectionsReportPage />;
  }

  if (route.path === "/reports/enquiry-trend") {
    return <EnquiryTrendReportPage />;
  }

  if (route.path === "/admin") {
    return <AdminPage />;
  }

  if (route.path === "/admin/users/new") {
    return <AdminUserBuilderPage />;
  }

  if (route.path === "/admin/rules/new") {
    return <ApprovalRuleBuilderPage />;
  }

  return <PlaceholderPage routeTitle={route.title} routePath={route.path} description={route.description} />;
}

function routeElement(route: AppRoute): ReactElement {
  return <RouteGate route={route} />;
}

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        {appRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={routeElement(route)} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
