import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import ProductManager from './pages/ProductManager';
import ProductsShowcase from './pages/ProductsShowcase';
import PurchaseBilling from './pages/PurchaseBilling';
import PurchaseBillsList from './pages/PurchaseBillsList';

import Invoices from './pages/Invoices';
import FlipkartReport from './pages/FlipkartReport';
import FlipkartGSTReport from './pages/FlipkartGSTReport';
import FlipkartCashBackReport from './pages/FlipkartCashBackReport';
import FlipkartDashboard from './pages/FlipkartDashboard';
import FlipkartLiveOrders from './pages/FlipkartLiveOrders';
import MeeshoReport from './pages/MeeshoReport';
import MeeshoSalesRepo from './pages/MeeshoSalesRepo';
import MeeshoSalesReturn from './pages/MeeshoSalesReturn';
import MeeshoDashboard from './pages/MeeshoDashboard';
import MeeshoLiveOrders from './pages/MeeshoLiveOrders';
import MeeshoTaxInvoice from './pages/MeeshoTaxInvoice';
import MeeshoAdsCost from './pages/MeeshoAdsCost';
import ProductPricing from './pages/ProductPricing';

import ExpenseManager from './pages/ExpenseManager';
import ExpenseBilling from './pages/ExpenseBilling';
import ExpenseBillsList from './pages/ExpenseBillsList';
import CustomerManager from './pages/CustomerManager';
import VendorManager from './pages/VendorManager';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/products" element={<ProductManager />} />
          <Route path="/products-showcase" element={<ProductsShowcase />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/purchase-billing" element={<PurchaseBilling />} />
          <Route path="/purchase-bills" element={<PurchaseBillsList />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/flipkart-report" element={<FlipkartReport />} />
          <Route path="/flipkart-gst-report" element={<FlipkartGSTReport />} />
          <Route path="/flipkart-cashback-report" element={<FlipkartCashBackReport />} />
          <Route path="/flipkart-dashboard" element={<FlipkartDashboard />} />
          <Route path="/flipkart-live-orders" element={<FlipkartLiveOrders />} />
          <Route path="/meesho-report" element={<MeeshoReport />} />
          <Route path="/meesho-sales-report" element={<MeeshoSalesRepo />} />
          <Route path="/meesho-sales-return" element={<MeeshoSalesReturn />} />
          <Route path="/meesho-dashboard" element={<MeeshoDashboard />} />
          <Route path="/meesho-live-orders" element={<MeeshoLiveOrders />} />
          <Route path="/meesho-tax-invoice" element={<MeeshoTaxInvoice />} />
          <Route path="/meesho-ads-cost" element={<MeeshoAdsCost />} />
          <Route path="/product-pricing" element={<ProductPricing />} />

          <Route path="/expenses/manage" element={<ExpenseManager />} />
          <Route path="/expenses/billing" element={<ExpenseBilling />} />
          <Route path="/expenses/history" element={<ExpenseBillsList />} />
          <Route path="/customers" element={<CustomerManager />} />
          <Route path="/vendors" element={<VendorManager />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
