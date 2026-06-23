import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import Home from './pages/Home'
import Profile from './pages/Profile'
import AccountSettings from './pages/AccountSettings'
import Preferences from './pages/Preferences'
import HelpSupport from './pages/HelpSupport'
import TestDynamoDB from './pages/TestDynamoDB'
import AuthCallback from './pages/AuthCallback'
import Landing from './pages/Landing'
import { useAuth, RequireAuth } from '@gdnaio/cognito-auth'

// Main category pages
import RawMaterials from './pages/RawMaterials'
import Calculator from './pages/Calculator'

// Settings pages
import DSPSettingsAndInfo from './pages/Settings/DSPSettingsAndInfo'
import WhiskeyKinds from './pages/Settings/WhiskeyKinds'
import TTBMaterialKinds from './pages/Settings/TTBMaterialKinds'
import BaseTaxRates from './pages/Settings/BaseTaxRates'
import SettingsRawMaterials from './pages/Settings/RawMaterials'
import CreateRawMaterial from './pages/Settings/CreateRawMaterial'
import RawMaterialBOM from './pages/Settings/RawMaterialBOM'
import CreateBOMItem from './pages/Settings/CreateBOMItem'
import InternalSpiritTypes from './pages/Settings/InternalSpiritTypes'
import NewInternalSpiritType from './pages/Settings/NewInternalSpiritType'
import MashBills from './pages/Settings/MashBills'
import NewMashBill from './pages/Settings/NewMashBill'
import Recipes from './pages/Settings/Recipes'
import EditRecipe from './pages/Settings/EditRecipe'
import ProductLines from './pages/Settings/ProductLines'
import CreateProductLine from './pages/Settings/CreateProductLine'
import ProductMasters from './pages/Settings/ProductMasters'
import MixedProductMasters from './pages/Settings/MixedProductMasters'
import Fermenters from './pages/Settings/Fermenters'
import CreateFermenter from './pages/Settings/CreateFermenter'
import CreateTank from './pages/Settings/CreateTank'
import SettingsTanks from './pages/Settings/Tanks'
import Vendors from './pages/Settings/Vendors'
import CreateVendor from './pages/Settings/CreateVendor'
import Customers from './pages/Settings/Customers'
import Contacts from './pages/Settings/Contacts'
import DSPs from './pages/Settings/DSPs'
import Owners from './pages/Settings/Owners'
import LinkedDistilleries from './pages/Settings/LinkedDistilleries'
import Rackhouses from './pages/Settings/Rackhouses'
import Warehouses from './pages/Settings/Warehouses'
import CreateWarehouse from './pages/Settings/CreateWarehouse'
import StartingTanks from './pages/Settings/StartingTanks'
import StartingFinishedGoods from './pages/Settings/StartingFinishedGoods'
import StartingRawMaterials from './pages/Settings/StartingRawMaterials'
import CreateInventoryItem from './pages/Settings/CreateInventoryItem'
import StartingOnsiteBarrels from './pages/Settings/StartingOnsiteBarrels'
import StartingOffsiteBarrels from './pages/Settings/StartingOffsiteBarrels'

// Administrator pages
import BulkUploadAll from './pages/Administrator/BulkUploadAll'
import DeleteTransactions from './pages/Administrator/DeleteTransactions'
import QuickBooksExport from './pages/Administrator/QuickBooksExport'
import ManageUsers from './pages/Administrator/ManageUsers'

// Logs and Reports pages
import TTBProductionReports from './pages/LogsAndReports/TTBProductionReports'
import TTBStorageReports from './pages/LogsAndReports/TTBStorageReports'
import TTBProcessingReports from './pages/LogsAndReports/TTBProcessingReports'
import TTBReportsChecker from './pages/LogsAndReports/TTBReportsChecker'
import ExciseTaxScheduleReturns from './pages/LogsAndReports/ExciseTaxScheduleReturns'
import WSPayGovChromeExtension from './pages/LogsAndReports/WSPayGovChromeExtension'
import WhiskeySystemLogs from './pages/LogsAndReports/WhiskeySystemLogs'
import DailyLogs from './pages/LogsAndReports/DailyLogs'

// Tanks pages
import TankStatus from './pages/Tanks/TankStatus'
import TankMoveLog from './pages/Tanks/TankMoveLog'
import FilteringLog from './pages/Tanks/FilteringLog'
import AdjustmentLog from './pages/Tanks/AdjustmentLog'
import RecordsOfDestruction from './pages/Tanks/RecordsOfDestruction'

// Finished Products pages
import FinishedGoodsInventory from './pages/FinishedProducts/FinishedGoodsInventory'
import NewFinishedGoodsTransfers from './pages/FinishedProducts/NewFinishedGoodsTransfers'
import FinishedGoodsTransfersLogs from './pages/FinishedProducts/FinishedGoodsTransfersLogs'
import NewSalesOrder from './pages/FinishedProducts/NewSalesOrder'
import SalesOrderLog from './pages/FinishedProducts/SalesOrderLog'
import InvoiceLog from './pages/FinishedProducts/InvoiceLog'
import PriceLists from './pages/FinishedProducts/PriceLists'

// Transfer In Bond pages
import NewToteTIBIn from './pages/TransferInBond/NewToteTIBIn'
import NewTankerTIBIn from './pages/TransferInBond/NewTankerTIBIn'
import NewBarrelTIBIn from './pages/TransferInBond/NewBarrelTIBIn'
import NewBulkBarrelTIBIn from './pages/TransferInBond/NewBulkBarrelTIBIn'
import NewFinishedProductTIBIn from './pages/TransferInBond/NewFinishedProductTIBIn'
import TIBInLog from './pages/TransferInBond/TIBInLog'
import NewTankToteTIBOut from './pages/TransferInBond/NewTankToteTIBOut'
import NewTankerTIBOut from './pages/TransferInBond/NewTankerTIBOut'
import NewFinishedProductTIBOut from './pages/TransferInBond/NewFinishedProductTIBOut'
import TIBOutLog from './pages/TransferInBond/TIBOutLog'

// Processing pages
import NewBatchingRun from './pages/Processing/NewBatchingRun'
import NewBatchingRunStep2 from './pages/Processing/NewBatchingRunStep2'
import NewBatchingRunStep3 from './pages/Processing/NewBatchingRunStep3'
import BatchingRunLog from './pages/Processing/BatchingRunLog'
import NewBottlingRun from './pages/Processing/NewBottlingRun'
import NewBottlingRunStep2 from './pages/Processing/NewBottlingRunStep2'
import NewBottlingRunStep3 from './pages/Processing/NewBottlingRunStep3'
import NewBottlingRunStep4 from './pages/Processing/NewBottlingRunStep4'
import BottlingRunLog from './pages/Processing/BottlingRunLog'

// Barrels pages
import NewFill from './pages/Barrels/NewFill'
import NewFillStep2 from './pages/Barrels/NewFillStep2'
import NewFillStep3 from './pages/Barrels/NewFillStep3'
import CreateReceipt from './pages/Barrels/CreateReceipt'
import BarrelFillLog from './pages/Barrels/BarrelFillLog'
import OnsiteBarrels from './pages/Barrels/OnsiteBarrels'
import OffsiteBarrels from './pages/Barrels/OffsiteBarrels'
import RackhouseInventory from './pages/Barrels/RackhouseInventory'
import QueuedDumps from './pages/Barrels/QueuedDumps'
import CompletedDumps from './pages/Barrels/CompletedDumps'
import BarrelHistory from './pages/Barrels/BarrelHistory'
import UpdateLog from './pages/Barrels/UpdateLog'
import EmptyBarrels from './pages/Barrels/EmptyBarrels'

// Production pages (only category with subcategories)
import NewFermentation from './pages/Production/NewFermentation'
import NewFermentationStep2 from './pages/Production/NewFermentationStep2'
import FermentationLog from './pages/Production/FermentationLog'
import FermenterStatus from './pages/Production/FermenterStatus'
import FermMoveLog from './pages/Production/FermMoveLog'
import FermentationScrapLog from './pages/Production/FermentationScrapLog'
import NewDistillation from './pages/Production/NewDistillation'
import DistillationLog from './pages/Production/DistillationLog'

/** Shared main scroll area: ambient background + responsive padding */
const APP_MAIN_LAYOUT_CLASS =
  'flex-1 overflow-y-auto main-content-scrollbar min-h-0 app-main-bg px-4 sm:px-6 lg:px-10 py-6 md:py-8'

function AppContent() {
  // TEMPORARILY DISABLED: Cognito authentication
  // Set to false to bypass authentication and show main app
  const AUTH_ENABLED = true
  
  const { isAuthenticated, user, handleRedirectCallback } = useAuth()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search)

    if (qs.has('code') && qs.has('state')) {
      handleRedirectCallback().finally(() => {
        window.history.replaceState({}, '', '/')
      })
      return
    }
  }, [handleRedirectCallback])

  // If auth is disabled, always show main app
  if (!AUTH_ENABLED) {
    return (
      <div className="flex h-screen overflow-hidden bg-base">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <TopBar />
          <main className={APP_MAIN_LAYOUT_CLASS}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/test-dynamodb" element={<TestDynamoDB />} />

              {/* User Account Pages */}
              <Route path="/profile" element={<Profile />} />
              <Route path="/account-settings" element={<AccountSettings />} />
              <Route path="/preferences" element={<Preferences />} />
              <Route path="/help-support" element={<HelpSupport />} />
                
              {/* Main category pages */}
              <Route path="/raw-materials" element={<RawMaterials />} />
              <Route path="/calculator" element={<Calculator />} />
                
              {/* Barrels subcategories */}
              <Route path="/barrels/new-fill" element={<NewFill />} />
              <Route path="/barrels/new-fill/step-2" element={<NewFillStep2 />} />
              <Route path="/barrels/new-fill/step-3" element={<NewFillStep3 />} />
              <Route path="/barrels/create-receipt" element={<CreateReceipt />} />
              <Route path="/barrels/barrel-fill-log" element={<BarrelFillLog />} />
              <Route path="/barrels/onsite-barrels" element={<OnsiteBarrels />} />
              <Route path="/barrels/offsite-barrels" element={<OffsiteBarrels />} />
              <Route path="/barrels/rackhouse-inventory" element={<RackhouseInventory />} />
              <Route path="/barrels/queued-dumps" element={<QueuedDumps />} />
              <Route path="/barrels/completed-dumps" element={<CompletedDumps />} />
              <Route path="/barrels/barrel-history" element={<BarrelHistory />} />
              <Route path="/barrels/update-log" element={<UpdateLog />} />
              <Route path="/barrels/empty-barrels" element={<EmptyBarrels />} />
                
              {/* Processing subcategories */}
              <Route path="/processing/new-batching-run" element={<NewBatchingRun />} />
              <Route path="/processing/new-batching-run/step-2" element={<NewBatchingRunStep2 />} />
              <Route path="/processing/new-batching-run/step-3" element={<NewBatchingRunStep3 />} />
              <Route path="/processing/batching-run-log" element={<BatchingRunLog />} />
              <Route path="/processing/new-bottling-run" element={<NewBottlingRun />} />
              <Route path="/processing/new-bottling-run/step-2" element={<NewBottlingRunStep2 />} />
              <Route path="/processing/new-bottling-run/step-3" element={<NewBottlingRunStep3 />} />
              <Route path="/processing/new-bottling-run/step-4" element={<NewBottlingRunStep4 />} />
              <Route path="/processing/bottling-run-log" element={<BottlingRunLog />} />
                
              {/* Transfer In Bond subcategories */}
              <Route path="/transfer-in-bond/new-tote-tib-in" element={<NewToteTIBIn />} />
              <Route path="/transfer-in-bond/new-tanker-tib-in" element={<NewTankerTIBIn />} />
              <Route path="/transfer-in-bond/new-barrel-tib-in" element={<NewBarrelTIBIn />} />
              <Route path="/transfer-in-bond/new-bulk-barrel-tib-in" element={<NewBulkBarrelTIBIn />} />
              <Route path="/transfer-in-bond/new-finished-product-tib-in" element={<NewFinishedProductTIBIn />} />
              <Route path="/transfer-in-bond/tib-in-log" element={<TIBInLog />} />
              <Route path="/transfer-in-bond/new-tank-tote-tib-out" element={<NewTankToteTIBOut />} />
              <Route path="/transfer-in-bond/new-tanker-tib-out" element={<NewTankerTIBOut />} />
              <Route path="/transfer-in-bond/new-finished-product-tib-out" element={<NewFinishedProductTIBOut />} />
              <Route path="/transfer-in-bond/tib-out-log" element={<TIBOutLog />} />
                
              {/* Finished Products subcategories */}
              <Route path="/finished-products/finished-goods-inventory" element={<FinishedGoodsInventory />} />
              <Route path="/finished-products/new-finished-goods-transfers" element={<NewFinishedGoodsTransfers />} />
              <Route path="/finished-products/finished-goods-transfers-logs" element={<FinishedGoodsTransfersLogs />} />
              <Route path="/finished-products/new-sales-order" element={<NewSalesOrder />} />
              <Route path="/finished-products/sales-order-log" element={<SalesOrderLog />} />
              <Route path="/finished-products/invoice-log" element={<InvoiceLog />} />
              <Route path="/finished-products/price-lists" element={<PriceLists />} />
                
              {/* Tanks subcategories */}
              <Route path="/tanks/tank-status" element={<TankStatus />} />
              <Route path="/tanks/tank-move-log" element={<TankMoveLog />} />
              <Route path="/tanks/filtering-log" element={<FilteringLog />} />
              <Route path="/tanks/adjustment-log" element={<AdjustmentLog />} />
              <Route path="/tanks/records-of-destruction" element={<RecordsOfDestruction />} />
                
              {/* Logs and Reports subcategories */}
              <Route path="/logs-and-reports/ttb-production-reports" element={<TTBProductionReports />} />
              <Route path="/logs-and-reports/ttb-storage-reports" element={<TTBStorageReports />} />
              <Route path="/logs-and-reports/ttb-processing-reports" element={<TTBProcessingReports />} />
              <Route path="/logs-and-reports/ttb-reports-checker" element={<TTBReportsChecker />} />
              <Route path="/logs-and-reports/excise-tax-schedule-returns" element={<ExciseTaxScheduleReturns />} />
              <Route path="/logs-and-reports/ws-pay-gov-chrome-extension" element={<WSPayGovChromeExtension />} />
              <Route path="/logs-and-reports/whiskey-system-logs" element={<WhiskeySystemLogs />} />
              <Route path="/logs-and-reports/daily-logs" element={<DailyLogs />} />
                
              {/* Administrator subcategories */}
              <Route path="/administrator/bulk-upload-all" element={<BulkUploadAll />} />
              <Route path="/administrator/delete-transactions" element={<DeleteTransactions />} />
              <Route path="/administrator/quickbooks-export" element={<QuickBooksExport />} />
              <Route path="/administrator/manage-users" element={<ManageUsers />} />
                
              {/* Settings subcategories */}
              <Route path="/settings/dsp-settings-and-info" element={<DSPSettingsAndInfo />} />
              <Route path="/settings/whiskey-kinds" element={<WhiskeyKinds />} />
              <Route path="/settings/ttb-material-kinds" element={<TTBMaterialKinds />} />
              <Route path="/settings/base-tax-rates" element={<BaseTaxRates />} />
              <Route path="/settings/raw-materials" element={<SettingsRawMaterials />} />
              <Route path="/settings/create-raw-material" element={<CreateRawMaterial />} />
              <Route path="/settings/raw-material-bom" element={<RawMaterialBOM />} />
              <Route path="/settings/create-bom-item" element={<CreateBOMItem />} />
              <Route path="/settings/internal-spirit-types" element={<InternalSpiritTypes />} />
              <Route path="/settings/new-internal-spirit-type" element={<NewInternalSpiritType />} />
              <Route path="/settings/mash-bills" element={<MashBills />} />
              <Route path="/settings/new-mash-bill" element={<NewMashBill />} />
              <Route path="/settings/recipes/:id/edit" element={<EditRecipe />} />
              <Route path="/settings/recipes" element={<Recipes />} />
              <Route path="/settings/product-lines" element={<ProductLines />} />
              <Route path="/settings/create-product-line" element={<CreateProductLine />} />
              <Route path="/settings/product-masters" element={<ProductMasters />} />
              <Route path="/settings/mixed-product-masters" element={<MixedProductMasters />} />
              <Route path="/settings/fermenters" element={<Fermenters />} />
              <Route path="/settings/create-fermenter" element={<CreateFermenter />} />
              <Route path="/settings/create-tank" element={<CreateTank />} />
              <Route path="/settings/tanks" element={<SettingsTanks />} />
              <Route path="/settings/vendors" element={<Vendors />} />
              <Route path="/settings/create-vendor" element={<CreateVendor />} />
              <Route path="/settings/customers" element={<Customers />} />
              <Route path="/settings/contacts" element={<Contacts />} />
              <Route path="/settings/dsps" element={<DSPs />} />
              <Route path="/settings/owners" element={<Owners />} />
              <Route path="/settings/linked-distilleries" element={<LinkedDistilleries />} />
              <Route path="/settings/rackhouses" element={<Rackhouses />} />
              <Route path="/settings/warehouses" element={<Warehouses />} />
              <Route path="/settings/create-warehouse" element={<CreateWarehouse />} />
              <Route path="/settings/starting-tanks" element={<StartingTanks />} />
              <Route path="/settings/starting-finished-goods" element={<StartingFinishedGoods />} />
              <Route path="/settings/starting-raw-materials" element={<StartingRawMaterials />} />
              <Route path="/settings/create-inventory-item" element={<CreateInventoryItem />} />
              <Route path="/settings/starting-onsite-barrels" element={<StartingOnsiteBarrels />} />
              <Route path="/settings/starting-offsite-barrels" element={<StartingOffsiteBarrels />} />
                
              {/* Production subcategories */}
              <Route path="/production/new-fermentation" element={<NewFermentation />} />
              <Route path="/production/new-fermentation/step-2" element={<NewFermentationStep2 />} />
              <Route path="/production/fermentation-log" element={<FermentationLog />} />
              <Route path="/production/fermenter-status" element={<FermenterStatus />} />
              <Route path="/production/ferm-move-log" element={<FermMoveLog />} />
              <Route path="/production/fermentation-scrap-log" element={<FermentationScrapLog />} />
              <Route path="/production/new-distillation" element={<NewDistillation />} />
              <Route path="/production/distillation-log" element={<DistillationLog />} />
            </Routes>
          </main>
        </div>
      </div>
    )
  }

  // Original auth-enabled code below (commented for easy re-enable)
  // Check auth state on mount and after callback
  useEffect(() => {
    console.log('AppContent: isAuthenticated=', isAuthenticated, 'user=', user ? 'exists' : 'null')
    
    // Give auth state a moment to initialize, especially after callback
    const checkAuth = () => {
      // If we're on the callback route, wait longer for auth to complete
      const isCallbackRoute = window.location.pathname === '/auth/callback'
      const delay = isCallbackRoute ? 3000 : 1000
      
      const timer = setTimeout(() => {
        setIsCheckingAuth(false)
        console.log('AppContent: Auth check complete, isAuthenticated:', isAuthenticated, 'user:', user ? 'exists' : 'null')
      }, delay)
      
      return () => clearTimeout(timer)
    }

    const cleanup = checkAuth()
    return cleanup
  }, [isAuthenticated, user])

  // Show loading while checking auth state (but allow callback route through)
  if (isCheckingAuth && !isAuthenticated && window.location.pathname !== '/auth/callback') {
    return (
      <div className="flex items-center justify-center min-h-screen app-main-bg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-border border-t-accent-gold mx-auto mb-4" />
          <p className="text-sm text-txt-secondary">Loading…</p>
        </div>
      </div>
    )
  }

  // Show landing page if not authenticated (except for callback route)
  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    )
  }

  // Show main app if authenticated
  return (
    <div className="flex h-screen overflow-hidden bg-base">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className={APP_MAIN_LAYOUT_CLASS}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/test-dynamodb" element={<TestDynamoDB />} />
              
            {/* User Account Pages */}
            <Route path="/profile" element={<Profile />} />
            <Route path="/account-settings" element={<AccountSettings />} />
            <Route path="/preferences" element={<Preferences />} />
            <Route path="/help-support" element={<HelpSupport />} />
              
            {/* Main category pages */}
            <Route path="/raw-materials" element={<RawMaterials />} />
            <Route path="/calculator" element={<Calculator />} />
              
            {/* Barrels subcategories */}
            <Route path="/barrels/new-fill" element={<NewFill />} />
            <Route path="/barrels/new-fill/step-2" element={<NewFillStep2 />} />
            <Route path="/barrels/new-fill/step-3" element={<NewFillStep3 />} />
            <Route path="/barrels/create-receipt" element={<CreateReceipt />} />
            <Route path="/barrels/barrel-fill-log" element={<BarrelFillLog />} />
            <Route path="/barrels/onsite-barrels" element={<OnsiteBarrels />} />
            <Route path="/barrels/offsite-barrels" element={<OffsiteBarrels />} />
            <Route path="/barrels/rackhouse-inventory" element={<RackhouseInventory />} />
            <Route path="/barrels/queued-dumps" element={<QueuedDumps />} />
            <Route path="/barrels/completed-dumps" element={<CompletedDumps />} />
            <Route path="/barrels/barrel-history" element={<BarrelHistory />} />
            <Route path="/barrels/update-log" element={<UpdateLog />} />
            <Route path="/barrels/empty-barrels" element={<EmptyBarrels />} />
              
            {/* Processing subcategories */}
            <Route path="/processing/new-batching-run" element={<NewBatchingRun />} />
            <Route path="/processing/new-batching-run/step-2" element={<NewBatchingRunStep2 />} />
            <Route path="/processing/new-batching-run/step-3" element={<NewBatchingRunStep3 />} />
            <Route path="/processing/batching-run-log" element={<BatchingRunLog />} />
            <Route path="/processing/new-bottling-run" element={<NewBottlingRun />} />
            <Route path="/processing/new-bottling-run/step-2" element={<NewBottlingRunStep2 />} />
            <Route path="/processing/new-bottling-run/step-3" element={<NewBottlingRunStep3 />} />
            <Route path="/processing/new-bottling-run/step-4" element={<NewBottlingRunStep4 />} />
            <Route path="/processing/bottling-run-log" element={<BottlingRunLog />} />
              
            {/* Transfer In Bond subcategories */}
            <Route path="/transfer-in-bond/new-tote-tib-in" element={<NewToteTIBIn />} />
            <Route path="/transfer-in-bond/new-tanker-tib-in" element={<NewTankerTIBIn />} />
            <Route path="/transfer-in-bond/new-barrel-tib-in" element={<NewBarrelTIBIn />} />
            <Route path="/transfer-in-bond/new-bulk-barrel-tib-in" element={<NewBulkBarrelTIBIn />} />
            <Route path="/transfer-in-bond/new-finished-product-tib-in" element={<NewFinishedProductTIBIn />} />
            <Route path="/transfer-in-bond/tib-in-log" element={<TIBInLog />} />
            <Route path="/transfer-in-bond/new-tank-tote-tib-out" element={<NewTankToteTIBOut />} />
            <Route path="/transfer-in-bond/new-tanker-tib-out" element={<NewTankerTIBOut />} />
            <Route path="/transfer-in-bond/new-finished-product-tib-out" element={<NewFinishedProductTIBOut />} />
            <Route path="/transfer-in-bond/tib-out-log" element={<TIBOutLog />} />
              
            {/* Finished Products subcategories */}
            <Route path="/finished-products/finished-goods-inventory" element={<FinishedGoodsInventory />} />
            <Route path="/finished-products/new-finished-goods-transfers" element={<NewFinishedGoodsTransfers />} />
            <Route path="/finished-products/finished-goods-transfers-logs" element={<FinishedGoodsTransfersLogs />} />
            <Route path="/finished-products/new-sales-order" element={<NewSalesOrder />} />
            <Route path="/finished-products/sales-order-log" element={<SalesOrderLog />} />
            <Route path="/finished-products/invoice-log" element={<InvoiceLog />} />
            <Route path="/finished-products/price-lists" element={<PriceLists />} />
              
            {/* Tanks subcategories */}
            <Route path="/tanks/tank-status" element={<TankStatus />} />
            <Route path="/tanks/tank-move-log" element={<TankMoveLog />} />
            <Route path="/tanks/filtering-log" element={<FilteringLog />} />
            <Route path="/tanks/adjustment-log" element={<AdjustmentLog />} />
            <Route path="/tanks/records-of-destruction" element={<RecordsOfDestruction />} />
              
            {/* Logs and Reports subcategories */}
            <Route path="/logs-and-reports/ttb-production-reports" element={<TTBProductionReports />} />
            <Route path="/logs-and-reports/ttb-storage-reports" element={<TTBStorageReports />} />
            <Route path="/logs-and-reports/ttb-processing-reports" element={<TTBProcessingReports />} />
            <Route path="/logs-and-reports/ttb-reports-checker" element={<TTBReportsChecker />} />
            <Route path="/logs-and-reports/excise-tax-schedule-returns" element={<ExciseTaxScheduleReturns />} />
            <Route path="/logs-and-reports/ws-pay-gov-chrome-extension" element={<WSPayGovChromeExtension />} />
            <Route path="/logs-and-reports/whiskey-system-logs" element={<WhiskeySystemLogs />} />
            <Route path="/logs-and-reports/daily-logs" element={<DailyLogs />} />
              
            {/* Administrator subcategories */}
            <Route path="/administrator/bulk-upload-all" element={<BulkUploadAll />} />
            <Route path="/administrator/delete-transactions" element={<DeleteTransactions />} />
            <Route path="/administrator/quickbooks-export" element={<QuickBooksExport />} />
            <Route path="/administrator/manage-users" element={<ManageUsers />} />
              
            {/* Settings subcategories */}
            <Route path="/settings/dsp-settings-and-info" element={<DSPSettingsAndInfo />} />
            <Route path="/settings/whiskey-kinds" element={<WhiskeyKinds />} />
            <Route path="/settings/ttb-material-kinds" element={<TTBMaterialKinds />} />
            <Route path="/settings/base-tax-rates" element={<BaseTaxRates />} />
            <Route path="/settings/raw-materials" element={<SettingsRawMaterials />} />
            <Route path="/settings/create-raw-material" element={<CreateRawMaterial />} />
            <Route path="/settings/raw-material-bom" element={<RawMaterialBOM />} />
            <Route path="/settings/create-bom-item" element={<CreateBOMItem />} />
            <Route path="/settings/internal-spirit-types" element={<InternalSpiritTypes />} />
            <Route path="/settings/new-internal-spirit-type" element={<NewInternalSpiritType />} />
            <Route path="/settings/mash-bills" element={<MashBills />} />
            <Route path="/settings/new-mash-bill" element={<NewMashBill />} />
            <Route path="/settings/recipes/:id/edit" element={<EditRecipe />} />
            <Route path="/settings/recipes" element={<Recipes />} />
            <Route path="/settings/product-lines" element={<ProductLines />} />
            <Route path="/settings/create-product-line" element={<CreateProductLine />} />
            <Route path="/settings/product-masters" element={<ProductMasters />} />
            <Route path="/settings/mixed-product-masters" element={<MixedProductMasters />} />
            <Route path="/settings/fermenters" element={<Fermenters />} />
            <Route path="/settings/create-fermenter" element={<CreateFermenter />} />
            <Route path="/settings/create-tank" element={<CreateTank />} />
            <Route path="/settings/tanks" element={<SettingsTanks />} />
            <Route path="/settings/vendors" element={<Vendors />} />
            <Route path="/settings/create-vendor" element={<CreateVendor />} />
            <Route path="/settings/customers" element={<Customers />} />
            <Route path="/settings/contacts" element={<Contacts />} />
            <Route path="/settings/dsps" element={<DSPs />} />
            <Route path="/settings/owners" element={<Owners />} />
            <Route path="/settings/linked-distilleries" element={<LinkedDistilleries />} />
            <Route path="/settings/rackhouses" element={<Rackhouses />} />
            <Route path="/settings/warehouses" element={<Warehouses />} />
            <Route path="/settings/create-warehouse" element={<CreateWarehouse />} />
            <Route path="/settings/starting-tanks" element={<StartingTanks />} />
            <Route path="/settings/starting-finished-goods" element={<StartingFinishedGoods />} />
            <Route path="/settings/starting-raw-materials" element={<StartingRawMaterials />} />
            <Route path="/settings/create-inventory-item" element={<CreateInventoryItem />} />
            <Route path="/settings/starting-onsite-barrels" element={<StartingOnsiteBarrels />} />
            <Route path="/settings/starting-offsite-barrels" element={<StartingOffsiteBarrels />} />
              
            {/* Production subcategories */}
            <Route path="/production/new-fermentation" element={<NewFermentation />} />
            <Route path="/production/new-fermentation/step-2" element={<NewFermentationStep2 />} />
            <Route path="/production/fermentation-log" element={<FermentationLog />} />
            <Route path="/production/fermenter-status" element={<FermenterStatus />} />
            <Route path="/production/ferm-move-log" element={<FermMoveLog />} />
            <Route path="/production/fermentation-scrap-log" element={<FermentationScrapLog />} />
            <Route path="/production/new-distillation" element={<NewDistillation />} />
            <Route path="/production/distillation-log" element={<DistillationLog />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App

