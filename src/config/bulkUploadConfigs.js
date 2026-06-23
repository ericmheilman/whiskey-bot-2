// Bulk upload configurations mapping Excel columns to DynamoDB fields
// Each config defines: tableName, displayName, and columnMap
// columnMap: { dbFieldName: { excelColumn, type, defaultValue } }

export const barrelDumpsConfig = {
  tableName: 'barrel_dumps',
  displayName: 'Barrel Dumps',
  columnMap: {
    dumpType: { excelColumn: 'Dump Type', type: 'string', defaultValue: '' },
    ageAtDump: { excelColumn: 'Age At Dump', type: 'string', defaultValue: '' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string', defaultValue: '' },
    barrelQty: { excelColumn: 'Qty', type: 'integer', defaultValue: 0 },
    toAccount: { excelColumn: 'To Account', type: 'string', defaultValue: '' },
    targetTank: { excelColumn: 'Target Tank', type: 'string', defaultValue: '' },
    totalOPG: { excelColumn: 'Total OPG', type: 'number', defaultValue: 0 },
    totalRPG: { excelColumn: 'Total RPG', type: 'number', defaultValue: 0 },
    totalLossPG: { excelColumn: 'Total Loss PG', type: 'number', defaultValue: 0 },
    percentLoss: { excelColumn: '% Loss', type: 'number', defaultValue: 0 },
    lotName: { excelColumn: 'Lot Name', type: 'string', defaultValue: '' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Value', type: 'number', defaultValue: 0 },
    status: { excelColumn: 'Status', type: 'string', defaultValue: 'completed' },
    sourceId: { excelColumn: 'Id', type: 'string' }
  }
}

export const barrelFillsConfig = {
  tableName: 'barrel_fill_logs',
  displayName: 'Barrel Fills',
  columnMap: {
    fillType: { excelColumn: 'Fill Type', type: 'string', defaultValue: 'Standard' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    notes: { excelColumn: 'Notes', type: 'string', defaultValue: '' },
    barrelIdRange: { excelColumn: 'Bbl Range', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    barrelType: { excelColumn: 'Barrel Stock', type: 'string' },
    cooperageSize: { excelColumn: 'Cooperage Size', type: 'number', defaultValue: 0 },
    typeOfBarrels: { excelColumn: 'Barrel Type', type: 'string' },
    barrelQty: { excelColumn: 'Qty', type: 'integer', defaultValue: 1 },
    sourceTankName: { excelColumn: 'Source Tank', type: 'string' },
    totalOPG: { excelColumn: 'Total OPG', type: 'number', defaultValue: 0 },
    saveLbs: { excelColumn: 'Gain(+)/Loss(-) PG', type: 'number', defaultValue: 0 },
    pf: { excelColumn: 'PF', type: 'number', defaultValue: 0 },
    tankPCStart: { excelColumn: 'Tank PG (Start)', type: 'number', defaultValue: 0 },
    tankPCEnd: { excelColumn: 'Tank PG (End)', type: 'number', defaultValue: 0 },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const batchingRunsConfig = {
  tableName: 'batching_runs',
  displayName: 'Batching Runs',
  columnMap: {
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    dsp: { excelColumn: 'DSP', type: 'string' },
    recipe: { excelColumn: 'Recipe', type: 'string' },
    ttbFormulaNumber: { excelColumn: 'TTB Formula #', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    firstSpiritTypeUsed: { excelColumn: '1st Spirit Type Used', type: 'string' },
    totalWGMade: { excelColumn: 'Total WG Made', type: 'number', defaultValue: 0 },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    batchNumber: { excelColumn: 'Batch Number', type: 'string' },
    internalRunName: { excelColumn: 'Internal Run Name', type: 'string' },
    lotName: { excelColumn: 'Internal Lot Name', type: 'string' },
    destTank: { excelColumn: 'Dest. Tank', type: 'string' },
    destinationAccount: { excelColumn: 'Src Acct', type: 'string' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const bottlingRunsConfig = {
  tableName: 'bottling_runs',
  displayName: 'Bottling Runs',
  columnMap: {
    bottlingNumber: { excelColumn: 'Bottling Number', type: 'string' },
    productLot: { excelColumn: 'Product Lot', type: 'string' },
    startCSSerial: { excelColumn: 'Start CS Serial #', type: 'string' },
    endCSSerial: { excelColumn: 'End CS Serial #', type: 'string' },
    lotName: { excelColumn: 'Lot Name', type: 'string' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    sourceTank: { excelColumn: 'Source Tank', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    recipe: { excelColumn: 'Recipe', type: 'string' },
    productMaster: { excelColumn: 'Product Master', type: 'string' },
    ttbFormulaNumber: { excelColumn: 'TTB Formula #', type: 'string' },
    totalCases: { excelColumn: 'Total Cases', type: 'integer', defaultValue: 0 },
    totalLooseBTL: { excelColumn: 'Total Loose BTL', type: 'integer', defaultValue: 0 },
    startingAmountInTank: { excelColumn: 'Starting PG In Tank', type: 'number', defaultValue: 0 },
    amountBottled: { excelColumn: 'Total PG Bottled', type: 'number', defaultValue: 0 },
    volumeBottled: { excelColumn: 'Total WG Bottled', type: 'number', defaultValue: 0 },
    amountLoss: { excelColumn: 'PG Loss', type: 'number', defaultValue: 0 },
    percentLossGain: { excelColumn: '% Loss(+)/Gain(-)', type: 'number', defaultValue: 0 },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const cooksConfig = {
  tableName: 'fermentation_cooks',
  displayName: 'Cooks',
  columnMap: {
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    cookNumber: { excelColumn: 'Cook Number', type: 'string' },
    lotName: { excelColumn: 'Lot Name', type: 'string' },
    fermenter: { excelColumn: 'Fermenter', type: 'string' },
    mashBillName: { excelColumn: 'Mash Bill', type: 'string' },
    totalBatchSize: { excelColumn: 'Gal', type: 'number', defaultValue: 0 },
    strippedDate: { excelColumn: 'Stripped Date', type: 'date' },
    totalDays: { excelColumn: 'Total Days', type: 'number', defaultValue: 0 },
    totalHours: { excelColumn: 'Total Hours', type: 'number', defaultValue: 0 },
    startingSG: { excelColumn: 'Start SG', type: 'number', defaultValue: 0 },
    potentialPF: { excelColumn: 'Potential PF', type: 'number', defaultValue: 0 },
    potentialPG: { excelColumn: 'Potential PG', type: 'number', defaultValue: 0 },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    observations: { excelColumn: 'Obs.', type: 'string' },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const destructionLogsConfig = {
  tableName: 'records_of_destruction',
  displayName: 'Destruction Logs',
  columnMap: {
    date: { excelColumn: 'Date', type: 'date' },
    type: { excelColumn: 'Type', type: 'string' },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    summary: { excelColumn: 'Summary', type: 'string' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const distillationRunsConfig = {
  tableName: 'distillation_runs',
  displayName: 'Distillation Runs',
  columnMap: {
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    distillationNumber: { excelColumn: 'Distillation Number', type: 'string' },
    lotName: { excelColumn: 'Lot Name', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    pgFeints: { excelColumn: 'PG Feints', type: 'number', defaultValue: 0 },
    feintsAccount: { excelColumn: 'Feints Account', type: 'string' },
    pgHeads: { excelColumn: 'PG Heads', type: 'number', defaultValue: 0 },
    headsAccount: { excelColumn: 'Heads Account', type: 'string' },
    pgHearts: { excelColumn: 'PG Hearts', type: 'number', defaultValue: 0 },
    heartsAccount: { excelColumn: 'Hearts Account', type: 'string' },
    pgTails: { excelColumn: 'PG Tails', type: 'number', defaultValue: 0 },
    tailsAccount: { excelColumn: 'Tails Account', type: 'string' },
    pgLowWines: { excelColumn: 'PG Low Wines', type: 'number', defaultValue: 0 },
    lowWinesAccount: { excelColumn: 'Low Wines Account', type: 'string' },
    inputPGProduction: { excelColumn: 'Input PG Production', type: 'number', defaultValue: 0 },
    inputPGStorage: { excelColumn: 'Input PG Storage', type: 'number', defaultValue: 0 },
    inputPGProcessing: { excelColumn: 'Input PG Processing', type: 'number', defaultValue: 0 },
    totalLbsFermUsed: { excelColumn: 'Total Lbs Ferm. Used', type: 'number', defaultValue: 0 },
    pgPerLbFermYield: { excelColumn: 'PG / Lb Ferm. Yield', type: 'number', defaultValue: 0 },
    pgPerBshlFermYield: { excelColumn: 'PG / Bshl Ferm. Yield', type: 'number', defaultValue: 0 },
    notes: { excelColumn: 'Notes', type: 'string' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const ordersConfig = {
  tableName: 'sales_orders',
  displayName: 'Orders',
  columnMap: {
    orderNumber: { excelColumn: 'Order #', type: 'string' },
    transactionDate: { excelColumn: 'Order Date', type: 'date' },
    shipDate: { excelColumn: 'Shipped Date', type: 'date' },
    status: { excelColumn: 'Status', type: 'string' },
    customer: { excelColumn: 'Customer', type: 'string' },
    poRef: { excelColumn: 'PO/Ref #', type: 'string' },
    sourceWarehouse: { excelColumn: 'Warehouse', type: 'string' },
    product: { excelColumn: 'Product', type: 'string' },
    productLine: { excelColumn: 'Product Line', type: 'string' },
    bottlingDate: { excelColumn: 'Bottling Date (YYMMDD)', type: 'string' },
    proof: { excelColumn: 'Proof', type: 'number', defaultValue: 0 },
    bottleSize: { excelColumn: 'Btl Size', type: 'number', defaultValue: 0 },
    bottlesPerCase: { excelColumn: 'Btls/CS', type: 'integer', defaultValue: 0 },
    externalSku: { excelColumn: 'External SKU', type: 'string' },
    totalCases: { excelColumn: 'Cases', type: 'integer', defaultValue: 0 },
    totalBottles: { excelColumn: 'Bottles', type: 'integer', defaultValue: 0 },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    totalWG: { excelColumn: 'Total WG', type: 'number', defaultValue: 0 },
    effectiveTaxRate: { excelColumn: 'Effective Tax Rate', type: 'number', defaultValue: 0 },
    totalTax: { excelColumn: 'Tax', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Order Id', type: 'string' },
  }
}

export const tankAdjustmentsConfig = {
  tableName: 'tank_adjustments',
  displayName: 'Tank Adjustments',
  columnMap: {
    date: { excelColumn: 'Date / Time', type: 'date' },
    account: { excelColumn: 'Account', type: 'string' },
    tankName: { excelColumn: 'Tank', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    originalPG: { excelColumn: 'Original PG', type: 'number', defaultValue: 0 },
    originalPF: { excelColumn: 'Original PF', type: 'number', defaultValue: 0 },
    finalPG: { excelColumn: 'Final PG', type: 'number', defaultValue: 0 },
    finalPF: { excelColumn: 'Final PF', type: 'number', defaultValue: 0 },
    netPGAdjustment: { excelColumn: 'Net PG Adjustment', type: 'number', defaultValue: 0 },
    notes: { excelColumn: 'Notes', type: 'string' },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const tankMovesConfig = {
  tableName: 'tank_moves',
  displayName: 'Tank Moves',
  columnMap: {
    date: { excelColumn: 'Date', type: 'date' },
    destinationAccount: { excelColumn: 'Destination Account', type: 'string' },
    sourceAccount: { excelColumn: 'Source Account', type: 'string' },
    sourceTankName: { excelColumn: 'Source Tank', type: 'string' },
    destinationTankName: { excelColumn: 'Destination Tank', type: 'string' },
    pureGallons: { excelColumn: 'PG', type: 'number', defaultValue: 0 },
    weightGallons: { excelColumn: 'WG', type: 'number', defaultValue: 0 },
    proofGallons: { excelColumn: 'PF', type: 'number', defaultValue: 0 },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const tankStatusConfig = {
  tableName: 'tank_status',
  displayName: 'Tank Status',
  columnMap: {
    tankName: { excelColumn: 'Tank Name', type: 'string' },
    account: { excelColumn: 'Account', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    subType: { excelColumn: 'Sub-Type', type: 'string' },
    weightGallons: { excelColumn: 'WG', type: 'number', defaultValue: 0 },
    proofGallons: { excelColumn: 'PF', type: 'number', defaultValue: 0 },
    pureGallons: { excelColumn: 'PG', type: 'number', defaultValue: 0 },
    percentFull: { excelColumn: '% Full', type: 'number', defaultValue: 0 },
    netWeight: { excelColumn: 'Net Wt (lbs)', type: 'number', defaultValue: 0 },
    anticipatedUse: { excelColumn: 'Anticipated Use', type: 'string' },
    estCases: { excelColumn: ' Est. Cases', type: 'integer', defaultValue: 0 },
    date: { excelColumn: 'Date', type: 'date' },
    ageOfSpirits: { excelColumn: 'Age of Spirits', type: 'string' },
    lastDumpedBblNo: { excelColumn: 'Last Dumped Bbl Name', type: 'string' },
    batchNotes: { excelColumn: 'Batch Notes', type: 'string' },
    lastDistillationRun: { excelColumn: 'Last Distillation Run#/Lot#', type: 'string' },
    tankOwner: { excelColumn: 'Owner', type: 'string' },
    dollarValue: { excelColumn: '$ Value', type: 'number', defaultValue: 0 },
  }
}

export const tibIncomingConfig = {
  tableName: 'tib_in_logs',
  displayName: 'TIB Incoming',
  columnMap: {
    tibNumber: { excelColumn: 'TIB Number', type: 'string' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    toAccount: { excelColumn: 'To Account', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    lotName: { excelColumn: 'Lot Name', type: 'string' },
    ttbFormulaNumber: { excelColumn: 'TTB Formula #', type: 'string' },
    description: { excelColumn: 'Desc.', type: 'string' },
    shippingDSPName: { excelColumn: 'Shipping DSP Name', type: 'string' },
    shippingDSPNo: { excelColumn: 'Shipping DSP No.', type: 'string' },
    reference: { excelColumn: 'Ref.', type: 'string' },
    poNumber: { excelColumn: 'PO #', type: 'string' },
    containerCount: { excelColumn: 'Container Ct', type: 'integer', defaultValue: 0 },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    totalWG: { excelColumn: 'Total WG', type: 'number', defaultValue: 0 },
    pf: { excelColumn: 'PF', type: 'number', defaultValue: 0 },
    dollarPerPG: { excelColumn: '$/PG', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const tibOutgoingConfig = {
  tableName: 'tib_out_logs',
  displayName: 'TIB Outgoing',
  columnMap: {
    tibOutNumber: { excelColumn: 'TIB Out Number', type: 'string' },
    type: { excelColumn: 'Type', type: 'string' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    description: { excelColumn: 'Desc.', type: 'string' },
    dspName: { excelColumn: 'DSP Name', type: 'string' },
    dspNo: { excelColumn: 'DSP No.', type: 'string' },
    reference: { excelColumn: 'Ref.', type: 'string' },
    containerCount: { excelColumn: 'Container Ct', type: 'integer', defaultValue: 0 },
    destAccount: { excelColumn: 'Dest. Account', type: 'string' },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    totalWG: { excelColumn: 'Total WG', type: 'number', defaultValue: 0 },
    pf: { excelColumn: 'PF', type: 'number', defaultValue: 0 },
    wip: { excelColumn: 'WIP', type: 'number', defaultValue: 0 },
    taxDue: { excelColumn: 'Tax Due', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const consumedMaterialsConfig = {
  tableName: 'consumed_materials',
  displayName: 'Consumed Materials',
  columnMap: {
    materialName: { excelColumn: 'Material Name', type: 'string' },
    lotNumber: { excelColumn: 'Lot Number', type: 'string' },
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    warehouseName: { excelColumn: 'Warehouse Name', type: 'string' },
    units: { excelColumn: 'Units', type: 'number', defaultValue: 0 },
    unitCost: { excelColumn: 'Unit Cost', type: 'number', defaultValue: 0 },
    measure: { excelColumn: 'Measure', type: 'string' },
    pgContributed: { excelColumn: 'PG Contributed', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    valueCapped: { excelColumn: 'Value Capped', type: 'string' },
    event: { excelColumn: 'Event', type: 'string' },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const filterTankSpiritsConfig = {
  tableName: 'filter_tank_spirits',
  displayName: 'Filter Tank Spirits',
  columnMap: {
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    account: { excelColumn: 'Account', type: 'string' },
    sourceTank: { excelColumn: 'Source Tank', type: 'string' },
    destinationTank: { excelColumn: 'Destination Tank', type: 'string' },
    pgsFiltered: { excelColumn: 'PGs Filtered', type: 'number', defaultValue: 0 },
    pgsLost: { excelColumn: 'PGs_Lost', type: 'number', defaultValue: 0 },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    laborHours: { excelColumn: 'Labor Hours', type: 'number', defaultValue: 0 },
    totalValue: { excelColumn: 'Total Value', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const finishedGoodsAdjustmentsConfig = {
  tableName: 'finished_goods_adjustments',
  displayName: 'Finished Goods Adjustments',
  columnMap: {
    date: { excelColumn: 'Date / Time', type: 'date' },
    warehouse: { excelColumn: 'Warehouse', type: 'string' },
    productType: { excelColumn: 'ProductType', type: 'string' },
    productName: { excelColumn: 'Product Name', type: 'string' },
    lotNumber: { excelColumn: 'Lot Number', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    adjustPG: { excelColumn: '(+/-) PG', type: 'number', defaultValue: 0 },
    adjustCases: { excelColumn: '(+/-) Cases', type: 'number', defaultValue: 0 },
    adjustBottles: { excelColumn: '(+/-) Bottles', type: 'number', defaultValue: 0 },
    adjustPackages: { excelColumn: '(+/-) Packages', type: 'number', defaultValue: 0 },
    adjustGal: { excelColumn: '(+/-) gal', type: 'number', defaultValue: 0 },
    newPG: { excelColumn: 'New PG', type: 'number', defaultValue: 0 },
    newCases: { excelColumn: 'New Cases', type: 'number', defaultValue: 0 },
    newBottles: { excelColumn: 'New Bottles', type: 'number', defaultValue: 0 },
    newPackages: { excelColumn: 'New Packages', type: 'number', defaultValue: 0 },
    comments: { excelColumn: 'Comments', type: 'string' },
    taxDue: { excelColumn: 'Tax Due', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const productsBottledConfig = {
  tableName: 'products_bottled',
  displayName: 'Products Bottled',
  columnMap: {
    runName: { excelColumn: 'Run Name', type: 'string' },
    date: { excelColumn: 'Date', type: 'date' },
    bottlingDateCode: { excelColumn: '(YYMMDD)', type: 'string' },
    productMaster: { excelColumn: 'Product Master', type: 'string' },
    internalSpiritType: { excelColumn: 'Internal Spirit Type', type: 'string' },
    sourceTank: { excelColumn: 'Source Tank', type: 'string' },
    proof: { excelColumn: 'Proof', type: 'number', defaultValue: 0 },
    bottleSize: { excelColumn: 'Btl Size', type: 'number', defaultValue: 0 },
    bottlesPerCase: { excelColumn: 'Btls/CS', type: 'integer', defaultValue: 0 },
    cases: { excelColumn: 'Cases', type: 'integer', defaultValue: 0 },
    bottles: { excelColumn: 'Bottles', type: 'integer', defaultValue: 0 },
    totalPG: { excelColumn: 'Total PG', type: 'number', defaultValue: 0 },
    totalWG: { excelColumn: 'Total WG', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Run Id', type: 'string' },
  }
}

export const queuedJobsConfig = {
  tableName: 'queued_jobs',
  displayName: 'Queued Jobs',
  columnMap: {
    jobName: { excelColumn: 'Job Name', type: 'string' },
    createDate: { excelColumn: 'Create Date', type: 'date' },
    startTime: { excelColumn: 'Start Time', type: 'date' },
    endTime: { excelColumn: 'End Time', type: 'date' },
    status: { excelColumn: 'Status', type: 'string' },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const receiptsConfig = {
  tableName: 'receipts',
  displayName: 'Receipts',
  columnMap: {
    timestamp: { excelColumn: 'Timestamp', type: 'date' },
    vendor: { excelColumn: 'Vendor', type: 'string' },
    poNumber: { excelColumn: 'PO Number', type: 'string' },
    bolRefNumber: { excelColumn: 'BOL/Ref Number', type: 'string' },
    material: { excelColumn: 'Material', type: 'string' },
    units: { excelColumn: 'Units', type: 'number', defaultValue: 0 },
    unitOfMeasure: { excelColumn: 'U of M', type: 'string' },
    lotName: { excelColumn: 'Lot Name', type: 'string' },
    warehouse: { excelColumn: 'Warehouse', type: 'string' },
    totalDollars: { excelColumn: 'Total $', type: 'number', defaultValue: 0 },
    materialDollars: { excelColumn: 'Material $', type: 'number', defaultValue: 0 },
    shippingDollars: { excelColumn: 'Shipping $', type: 'number', defaultValue: 0 },
    taxDollars: { excelColumn: 'Tax $', type: 'number', defaultValue: 0 },
    totalDollarsPerUnit: { excelColumn: 'Total $/Unit', type: 'number', defaultValue: 0 },
    sourceId: { excelColumn: 'Id', type: 'string' },
  }
}

export const allUploadConfigs = {
  barrel_dumps: barrelDumpsConfig,
  barrel_fills: barrelFillsConfig,
  batching_runs: batchingRunsConfig,
  bottling_runs: bottlingRunsConfig,
  consumed_materials: consumedMaterialsConfig,
  cooks: cooksConfig,
  destruction_logs: destructionLogsConfig,
  distillation_runs: distillationRunsConfig,
  filter_tank_spirits: filterTankSpiritsConfig,
  finished_goods_adjustments: finishedGoodsAdjustmentsConfig,
  orders: ordersConfig,
  products_bottled: productsBottledConfig,
  queued_jobs: queuedJobsConfig,
  receipts: receiptsConfig,
  tank_adjustments: tankAdjustmentsConfig,
  tank_moves: tankMovesConfig,
  tank_status: tankStatusConfig,
  tib_incoming: tibIncomingConfig,
  tib_outgoing: tibOutgoingConfig,
}
