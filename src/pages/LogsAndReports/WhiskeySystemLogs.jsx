import { Link } from 'react-router-dom'

function WhiskeySystemLogs() {
  // Define log items with their routes
  const logItems = [
    { name: 'Tank Move Log', path: '/tanks/tank-move-log' },
    { name: 'Filter Tank Spirit Log', path: '/tanks/filtering-log' },
    { name: 'Adjustment Log: Tanks', path: '/tanks/adjustment-log' },
    { name: 'Adjustment Log: Finished Goods', path: '/finished-products/finished-goods-transfers-logs' }, // Using finished goods transfers log as closest match
    { name: 'Receipts Log', path: '/raw-materials' }, // Using raw materials page as closest match
    { name: 'Cooks Log', path: '/production/fermentation-log' },
    { name: 'Material Consumption Log', path: '/raw-materials' }, // Using raw materials page as closest match
    { name: 'Distillation Run Log', path: '/production/distillation-log' },
    { name: 'Batching Run Log', path: '/processing/batching-run-log' },
    { name: 'Bottling Run Log', path: '/processing/bottling-run-log' },
    { name: 'Product Detail Bottling Log', path: '/processing/bottling-run-log' }, // Using bottling run log as closest match
    { name: 'Product Detail Order Log', path: '/finished-products/sales-order-log' }, // Using sales order log as closest match
    { name: 'Barrel Fill Log', path: '/barrels/barrel-fill-log' },
    { name: 'Barrel Dump Log', path: '/barrels/completed-dumps' },
    { name: 'Barrel Delete Log', path: '/barrels/barrel-fill-log' }, // Using barrel fill log as closest match
    { name: 'Destruction Logs', path: '/tanks/records-of-destruction' },
    { name: 'Transfer Spirit In Log', path: '/transfer-in-bond/tib-in-log' },
    { name: 'Transfer Spirits Out Log', path: '/transfer-in-bond/tib-out-log' },
    { name: 'Inventory Lot Splits Log', path: '/raw-materials' }, // Using raw materials page as closest match
    { name: 'Queued Jobs Log', path: '/barrels/queued-dumps' }, // Using queued dumps as closest match
  ]

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-caption text-accent-gold uppercase tracking-widest">
            Logs and Reports
          </span>
        </div>
        <h1 className="text-title text-txt-primary">
          Whiskey Systems Logs
        </h1>
      </div>

      {/* Log List */}
      <div className="flex-1">
        <div className="space-y-2">
          {logItems.map((item, index) => (
            <div key={index}>
              <Link
                to={item.path}
                className="text-blue-400 hover:text-blue-300 underline transition-colors duration-150 text-base"
              >
                {item.name}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default WhiskeySystemLogs
