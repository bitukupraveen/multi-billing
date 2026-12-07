export interface Product {
    id: string;
    sku: string;
    title: string;
    category: string;
    mrp: number;
    purchasePrice: number;
    salePrice: number;
    image: string; // URL or Base64
    quantity: number;
    hsnCode?: string;
    gstRate: number; // 0, 5, 12, 18, 28
    status?: 'active' | 'inactive';
    flipkartUrl?: string;
    amazonUrl?: string;
    meeshoUrl?: string;
    websiteUrl?: string;
}

export interface Customer {
    id: string;
    name: string;
    email: string;
    phone: string;
    gst?: string;
    address: string;
}

export interface Vendor {
    id: string;
    name: string;
    phone: string;
    gst?: string;
    address: string;
}

// CartItem allows string for editable fields to support typing decimals (e.g. "10.")
export interface CartItem extends Omit<Product, 'mrp' | 'salePrice' | 'purchasePrice' | 'gstRate'> {
    mrp: number | string;
    salePrice: number | string;
    purchasePrice: number | string;
    gstRate: number | string;
    quantity: number;
    discount: number | string; // Percentage
    // Inherited from Product but need explicit re-declaration if omitted? 
    // Omit removes them, so we just add them back with union type.
    // We need to ensure other Product props are still there.
    id: string;
    sku: string;
    title: string;
    category: string;
    image: string;
    hsnCode?: string;
}

export interface InvoiceItem {
    productId: string;
    productName: string;
    quantity: number;
    mrp: number;      // Snapshot
    price: number;    // Unit Price (Snapshot)
    discount: number; // Percentage (Snapshot)
    tax: number;      // Tax Rate (Snapshot)
    total: number;
}

export type ChannelType = 'OFFLINE' | 'AMAZON' | 'FLIPKART' | 'MEESHO' | 'WEBSITE';
export type InvoiceType = 'SALES' | 'RETURN' | 'PURCHASE';

export interface Invoice {
    id: string;
    date: string;
    customerId: string;
    customerName: string;
    customerPhone?: string;
    items: InvoiceItem[];
    subTotal: number;
    tax: number;
    logisticsFee?: number;
    marketplaceFee?: number;
    otherTax?: number;
    refundAmount?: number;
    totalAmount: number;

    // Phase 1 Updates
    channel?: ChannelType;
    channelOrderId?: string;
    invoiceType?: InvoiceType;
    pdfPath?: string;
    taxType?: 'inclusive' | 'exclusive';
}

export interface PurchaseBill extends Invoice {
    vendorName: string; // instead of customerName
    deliveryCharges: number;
}

export interface ExpenseItem {
    id: string;
    title: string;
    category: string; // e.g., "Office", "Rent", "Utilities"
    defaultPrice?: number; // Optional default cost
    taxRate?: number;
    hsnCode?: string;
    description?: string;
    status?: 'active' | 'inactive';
}

export interface ExpenseBill {
    id: string;
    date: string;
    vendorName: string; // Who was paid?
    sellerGstNo?: string;
    orderNo?: string;
    items: {
        expenseItemId: string;
        expenseItemName: string;
        description?: string;
        quantity: number;
        unitPrice: number;
        discount: number;
        taxRate: number;
        taxAmount: number;
        amount: number; // Total line amount (Net + Tax)
    }[];
    totalAmount: number;
    shippingCharges?: number;
    notes?: string;
    paymentMethod?: string; // e.g., "Cash", "UPI", "Bank Transfer"
    uploadDate: string; // For sorting/metadata
}

export interface FlipkartOrder {
    id?: string;
    // Payment Details
    neftId?: string;
    paymentDate?: string;
    bankSettlementValue?: number;
    inputGstTcsCredits?: number;
    incomeTaxCredits?: number;

    // Transaction Summary
    orderId?: string;
    orderItemId?: string;
    saleAmount?: number;
    totalOfferAmountSum?: number;
    myShare?: number;
    customerAddOnsAmount?: number;
    marketplaceFee?: number;
    taxes?: number;
    offerAdjustmentsSum?: number;
    protectionFund?: number;
    refund?: number;

    // Marketplace Fees
    tier?: string;
    commissionRate?: number;
    commission?: number;
    fixedFee?: number;
    collectionFee?: number;
    pickAndPackFee?: number;
    shippingFee?: number;
    reverseShippingFee?: number;
    noCostEmiFeeReimbursement?: number;
    installationFee?: number;
    techVisitFee?: number;
    uninstallationPackagingFee?: number;
    customerAddOnsAmountRecovery?: number;
    franchiseFee?: number;
    shopsyMarketingFee?: number;
    productCancellationFee?: number;

    // Taxes
    tcs?: number;
    tds?: number;
    gstOnMpFees?: number;
    igstAmount?: number;
    cgstAmount?: number;
    sgstAmount?: number;

    // Offer Adjustments
    offerAmountSettledAsDiscountInMpFee?: number;
    itemGstRate?: number;
    discountInMpFees?: number;
    gstOnDiscount?: number;
    totalDiscountInMpFee?: number;
    offerAdjustment?: number;

    // Shipping Details
    deadWeight?: number;
    lengthBreadthHeight?: string;
    volumetricWeight?: number;
    chargeableWeightSource?: string;
    chargeableWeightType?: string;
    chargeableWtSlab?: number;
    shippingZone?: string;

    // Order Details
    orderDate?: string;
    dispatchDate?: string;
    orderType?: string;
    fulfilmentType?: string;
    sellerSku?: string;
    quantity?: number;
    productSubCategory?: string;
    additionalInformation?: string;
    returnType?: string;
    shopsyOrder?: string;
    itemReturnStatus?: string;
    orderStatus?: string; // For GST Sync

    // Buyer Invoice Details
    invoiceId?: string;
    invoiceDate?: string;

    // Buyer Sale Details
    totalSaleAmount?: number;
    totalOfferAmount?: number;
    freeShippingOffer?: number;
    nonFreeShippingOffer?: number;

    // My Share
    totalMyShare?: number;
    myShareFreeShippingOffer?: number;
    myShareNonFreeShippingOffer?: number;

    uploadDate: string;
    profitLoss?: number;
    rawData?: Record<string, any>;
}

export interface MeeshoOrder {
    id?: string;
    // Order Related Details
    subOrderNo: string;
    orderDate?: string;
    dispatchDate?: string;
    productName?: string;
    supplierSku?: string;
    catalogId?: string;
    orderSource?: string;
    liveOrderStatus?: string;
    productGstPercentage?: number;
    listingPrice?: number;
    quantity?: number;

    // Payment Details
    transactionId?: string;
    paymentDate?: string;
    finalSettlementAmount?: number;

    // Revenue Details
    priceType?: string;
    totalSaleAmount?: number;
    totalSaleReturnAmount?: number;
    fixedFeeRevenue?: number;
    warehousingFeeRevenue?: number;
    returnPremium?: number;
    returnPremiumOfReturn?: number;

    // Deductions
    meeshoCommissionPercentage?: number;
    meeshoCommission?: number;
    meeshoGoldPlatformFee?: number;
    meeshoMallPlatformFee?: number;
    fixedFeeDeduction?: number;
    warehousingFeeDeduction?: number;
    returnShippingCharge?: number;
    gstCompensationPRP?: number;
    shippingCharge?: number;

    // Other Charges
    otherSupportServiceCharges?: number;
    waivers?: number;
    netOtherSupportServiceCharges?: number;
    gstOnNetOtherSupportServiceCharges?: number;

    // TCS & TDS
    tcs?: number;
    tdsRatePercentage?: number;
    tds?: number;

    // Compensation Details
    compensation?: number;
    claims?: number;
    recovery?: number;
    compensationReason?: string;
    claimsReason?: string;
    recoveryReason?: string;

    uploadDate: string;
    profitLoss?: number;
    rawData?: Record<string, any>;
}

export interface FlipkartGSTReportRecord {
    id?: string;
    sellerGstin?: string;
    orderId?: string;
    orderItemId?: string;
    productTitle?: string;
    fsn?: string;
    sku?: string;
    hsnCode?: string;
    eventType?: string;
    eventSubType?: string;
    orderType?: string;
    fulfilmentType?: string;
    orderDate?: string;
    orderApprovalDate?: string;
    itemQuantity?: number;
    shippedFromState?: string;
    warehouseId?: string;
    priceBeforeDiscount?: number;
    totalDiscount?: number;
    sellerShare?: number;
    bankOfferShare?: number;
    priceAfterDiscount?: number;
    shippingCharges?: number;
    finalInvoiceAmount?: number;
    taxType?: string;
    taxableValue?: number;
    cstRate?: number;
    cstAmount?: number;
    vatRate?: number;
    vatAmount?: number;
    luxuryCessRate?: number;
    luxuryCessAmount?: number;
    igstRate?: number;
    igstAmount?: number;
    cgstRate?: number;
    cgstAmount?: number;
    sgstRate?: number;
    sgstAmount?: number;
    tcsIgstRate?: number;
    tcsIgstAmount?: number;
    tcsCgstRate?: number;
    tcsCgstAmount?: number;
    tcsSgstRate?: number;
    tcsSgstAmount?: number;
    totalTcsDeducted?: number;
    buyerInvoiceId?: string;
    buyerInvoiceDate?: string;
    buyerInvoiceAmount?: number;
    billingPincode?: string;
    billingState?: string;
    deliveryPincode?: string;
    deliveryState?: string;
    usualPrice?: number;
    isShopsyOrder?: string;
    tdsRate?: number;
    tdsAmount?: number;
    irn?: string;
    businessName?: string;
    businessGstNumber?: string;
    beneficiaryName?: string;
    imei?: string;
    uploadDate: string;
    rawData?: Record<string, any>;
}

export interface FlipkartCashBackReportRecord {
    id?: string;
    sellerGstin?: string;
    orderId?: string;
    orderItemId?: string;
    documentType?: string;
    documentSubType?: string;
    noteId?: string; // Credit Note ID/ Debit Note ID
    invoiceAmount?: number;
    invoiceDate?: string;
    taxableValue?: number;
    luxuryCessRate?: number;
    luxuryCessAmount?: number;
    igstRate?: number;
    igstAmount?: number;
    cgstRate?: number;
    cgstAmount?: number;
    sgstRate?: number;
    sgstAmount?: number;
    tcsIgstRate?: number;
    tcsIgstAmount?: number;
    tcsCgstRate?: number;
    tcsCgstAmount?: number;
    tcsSgstRate?: number;
    tcsSgstAmount?: number;
    totalTcsDeducted?: number;
    deliveryState?: string;
    isShopsyOrder?: string;
    tdsRate?: number;
    tdsAmount?: number;
    irn?: string;
    businessName?: string;
    businessGstNumber?: string;
    uploadDate: string;
    rawData?: Record<string, any>;
}

export interface MeeshoSalesRepoRecord {
    id?: string;
    identifier?: string;
    sup_name?: string;
    gstin?: string;
    sub_order_num?: string;
    order_date?: string;
    hsn_code?: string;
    quantity?: number;
    gst_rate?: number;
    total_taxable_sale_value?: number;
    tax_amount?: number;
    total_invoice_value?: number;
    taxable_shipping?: number;
    end_customer_state_new?: string;
    enrollment_no?: string;
    
    manifest_date?: string;
    transaction_type?: string;
    eco_tcs_gstin?: string;
    financial_year?: string;
    month_number?: number;
    supplier_id?: string;
    uploadDate?: string;
    rawData?: Record<string, any>;
}

export interface MeeshoSalesReturnRecord {
    id?: string;
    identifier?: string;
    sup_name?: string;
    gstin?: string;
    sub_order_num?: string;
    order_date?: string;
    
    hsn_code?: string;
    quantity?: number;
    gst_rate?: number;
    total_taxable_sale_value?: number;
    tax_amount?: number;
    total_invoice_value?: number;
    taxable_shipping?: number;
    end_customer_state_new?: string;
    enrollment_no?: string;
    financial_year?: string;
    month_number?: number;
    supplier_id?: string;
    uploadDate?: string;
    rawData?: Record<string, any>;
}

export interface MeeshoLiveOrder {
    id?: string;
    orderId: string;
    subOrderId: string;
    meeshoId: string;
    productTitle: string;
    skuId: string;
    quantity: number;
    dispatchDate: string; // Dispatch Date/SLA
    uploadDate: string;
    rawData?: Record<string, any>;
}

export interface FlipkartLiveOrder {
    id?: string;
    orderedOn?: string;
    shipmentId?: string;
    orderItemId?: string;
    orderId?: string;
    hsnCode?: string;
    orderState?: string;
    orderType?: string;
    fsn?: string;
    sku?: string;
    product?: string;
    invoiceNo?: string;
    cgst?: number;
    igst?: number;
    sgst?: number;
    invoiceDate?: string;
    invoiceAmount?: number;
    sellingPricePerItem?: number;
    shippingAndHandlingCharges?: number;
    quantity?: number;
    priceIncludingFkmpContributionAndSubsidy?: number;
    buyerName?: string;
    shipToName?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    dispatchAfterDate?: string;
    dispatchByDate?: string;
    formRequirement?: string;
    trackingId?: string;
    packageLengthCm?: number;
    packageBreadthCm?: number;
    packageHeightCm?: number;
    packageWeightKg?: number;
    readyToMake?: string;
    uploadDate: string;
    rawData?: Record<string, unknown>;
}

export interface MeeshoTaxInvoiceRecord {
    id?: string;
    type?: string; // e.g., SALE / RETURN
    order?: string; // Order id / number
    date?: string; // Order / Invoice date
    subOrderNo?: string;
    productDescription?: string;
    hsn?: string;
    invoiceNo?: string;
    uploadDate?: string;
    rawData?: Record<string, any>;
}

export interface MeeshoAdsCostRecord {
    id?: string;
    deductionDuration?: string; // e.g., '2026-01'
    deductionDate?: string; // specific date
    campaignId?: string;
    adCost?: number;
    creditsWaiversDiscounts?: number;
    adCostInclCredits?: number;
    gst?: number;
    totalAdsCost?: number;
    uploadDate?: string;
    rawData?: Record<string, any>;
}
