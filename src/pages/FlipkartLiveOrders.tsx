import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { AlertCircle, CheckCircle, ChevronLeft, ChevronRight, Download, Eye, Loader, Save, Search, Trash2, Upload } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import type { FlipkartLiveOrder } from '../types';

type LiveOrderField = {
    key: keyof FlipkartLiveOrder;
    label: string;
    type?: 'number';
};

const fieldGroups: { title: string; fields: LiveOrderField[] }[] = [
    { title: 'Order', fields: [
        { key: 'orderedOn', label: 'Ordered On' }, { key: 'shipmentId', label: 'Shipment ID' },
        { key: 'orderItemId', label: 'Order Item ID' }, { key: 'orderId', label: 'Order ID' },
        { key: 'hsnCode', label: 'HSN Code' }, { key: 'orderState', label: 'Order State' },
        { key: 'orderType', label: 'Order Type' }, { key: 'fsn', label: 'FSN' },
        { key: 'sku', label: 'SKU' }, { key: 'product', label: 'Product' }
    ] },
    { title: 'Invoice & Pricing', fields: [
        { key: 'invoiceNo', label: 'Invoice No.' }, { key: 'cgst', label: 'CGST', type: 'number' },
        { key: 'igst', label: 'IGST', type: 'number' }, { key: 'sgst', label: 'SGST', type: 'number' },
        { key: 'invoiceDate', label: 'Invoice Date (mm/dd/yy)' }, { key: 'invoiceAmount', label: 'Invoice Amount', type: 'number' },
        { key: 'sellingPricePerItem', label: 'Selling Price Per Item', type: 'number' },
        { key: 'shippingAndHandlingCharges', label: 'Shipping and Handling Charges', type: 'number' },
        { key: 'quantity', label: 'Quantity', type: 'number' },
        { key: 'priceIncludingFkmpContributionAndSubsidy', label: 'Price inc. FKMP Contribution & Subsidy', type: 'number' }
    ] },
    { title: 'Buyer & Delivery', fields: [
        { key: 'buyerName', label: 'Buyer name' }, { key: 'shipToName', label: 'Ship to name' },
        { key: 'addressLine1', label: 'Address Line 1' }, { key: 'addressLine2', label: 'Address Line 2' },
        { key: 'city', label: 'City' }, { key: 'state', label: 'State' }, { key: 'pinCode', label: 'PIN Code' }
    ] },
    { title: 'Dispatch & Package', fields: [
        { key: 'dispatchAfterDate', label: 'Dispatch After date' }, { key: 'dispatchByDate', label: 'Dispatch by date' },
        { key: 'formRequirement', label: 'Form requirement' }, { key: 'trackingId', label: 'Tracking ID' },
        { key: 'packageLengthCm', label: 'Package Length (cm)', type: 'number' },
        { key: 'packageBreadthCm', label: 'Package Breadth (cm)', type: 'number' },
        { key: 'packageHeightCm', label: 'Package Height (cm)', type: 'number' },
        { key: 'packageWeightKg', label: 'Package Weight (kg)', type: 'number' },
        { key: 'readyToMake', label: 'Ready to Make' }
    ] }
];

const normalizeHeader = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const numberFields = new Set<keyof FlipkartLiveOrder>(fieldGroups.flatMap(group => group.fields.filter(field => field.type === 'number').map(field => field.key)));
const headerAliases: Partial<Record<keyof FlipkartLiveOrder, string[]>> = {
    orderItemId: ['orderitemid'],
    pinCode: ['pincode', 'pin'],
    priceIncludingFkmpContributionAndSubsidy: ['priceincfkmpcontributionsubsidy', 'priceincludingfkmpcontributionsubsidy']
};

const recordIdentity = (order: Partial<FlipkartLiveOrder>) => order.orderItemId || order.shipmentId || order.orderId || '';

const FlipkartLiveOrders: React.FC = () => {
    const { data: savedOrders, add, update, remove, loading } = useFirestore<FlipkartLiveOrder>('flipkartLiveOrders');
    const [parsedData, setParsedData] = useState<Record<string, unknown>[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [skipDuplicates, setSkipDuplicates] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState<FlipkartLiveOrder | null>(null);
    const [editing, setEditing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const itemsPerPage = 10;

    const mapRow = (row: Record<string, unknown>, uploadDate: string): Omit<FlipkartLiveOrder, 'id'> => {
        const headers = Object.keys(row);
        const result: Record<string, unknown> = { uploadDate, rawData: row };
        fieldGroups.flatMap(group => group.fields).forEach(field => {
            const aliases = [normalizeHeader(field.label), ...(headerAliases[field.key] || [])];
            const header = headers.find(key => aliases.includes(normalizeHeader(key)));
            const value = header ? row[header] : undefined;
            if (value === undefined || value === null || value === '') return;
            if (numberFields.has(field.key)) {
                const numericValue = Number(String(value).replace(/[^0-9.-]/g, ''));
                result[field.key] = Number.isFinite(numericValue) ? numericValue : 0;
            } else if (value instanceof Date) {
                result[field.key] = value.toISOString().slice(0, 10);
            } else {
                result[field.key] = String(value).trim();
            }
        });
        return result as Omit<FlipkartLiveOrder, 'id'>;
    };

    const duplicateStats = useMemo(() => {
        const existing = new Set(savedOrders.map(recordIdentity).filter(Boolean));
        const incoming = new Set<string>();
        let duplicates = 0;
        let newRecords = 0;
        parsedData.forEach(row => {
            const identity = recordIdentity(mapRow(row, ''));
            if (!identity || existing.has(identity) || incoming.has(identity)) duplicates++;
            else {
                incoming.add(identity);
                newRecords++;
            }
        });
        return { duplicates, newRecords };
    }, [parsedData, savedOrders]);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setError(null);
        setSaveSuccess(false);
        const reader = new FileReader();
        reader.onload = (loadEvent) => {
            try {
                const workbook = XLSX.read(loadEvent.target?.result, { type: 'binary', cellDates: true });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '', raw: false });
                if (!data.length) throw new Error('No order rows found in the Excel file.');
                const headers = Object.keys(data[0]).map(normalizeHeader);
                if (!headers.includes('orderitemid') && !headers.includes('shipmentid') && !headers.includes('orderid')) {
                    throw new Error('This file does not look like a Flipkart Live Orders sheet. Expected Order Item ID, Shipment ID, or Order Id.');
                }
                setParsedData(data);
            } catch (uploadError) {
                setError(uploadError instanceof Error ? uploadError.message : 'Failed to parse the Excel file.');
                setParsedData([]);
            }
        };
        reader.readAsBinaryString(file);
        event.target.value = '';
    };

    const handleSaveUpload = async () => {
        if (!parsedData.length) return;
        setSaving(true);
        setError(null);
        try {
            const uploadDate = new Date().toISOString();
            const existing = new Set(savedOrders.map(recordIdentity).filter(Boolean));
            const imported = new Set<string>();
            for (const row of parsedData) {
                const record = mapRow(row, uploadDate);
                const identity = recordIdentity(record);
                if (!identity) continue;
                if (skipDuplicates && (existing.has(identity) || imported.has(identity))) continue;
                await add(record);
                imported.add(identity);
            }
            setParsedData([]);
            setSaveSuccess(true);
            window.setTimeout(() => setSaveSuccess(false), 3000);
        } catch (saveError) {
            setError(saveError instanceof Error ? `Failed to save data: ${saveError.message}` : 'Failed to save live orders.');
        } finally {
            setSaving(false);
        }
    };

    const filteredOrders = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        if (!query) return savedOrders;
        return savedOrders.filter(order => [order.orderId, order.orderItemId, order.shipmentId, order.sku, order.product, order.buyerName, order.trackingId]
            .some(value => value?.toLowerCase().includes(query)));
    }, [savedOrders, searchTerm]);
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
    const pageOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleExport = () => {
        const rows = savedOrders.map(order => Object.fromEntries([
            ...fieldGroups.flatMap(group => group.fields).map(field => [field.label, order[field.key] ?? '']),
            ['Upload Date', order.uploadDate]
        ]));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Flipkart Live Orders');
        XLSX.writeFile(workbook, `Flipkart_Live_Orders_${new Date().toISOString().slice(0, 10)}.xlsx`);
    };

    const handleSaveEdit = async () => {
        if (!selectedOrder?.id) return;
        const { id, ...record } = selectedOrder;
        await update(id, record);
        setSelectedOrder(null);
        setEditing(false);
    };

    const handleDelete = async (order: FlipkartLiveOrder) => {
        if (order.id && window.confirm(`Delete live order ${order.orderItemId || order.orderId || ''}?`)) await remove(order.id);
    };

    const handleBulkDelete = async () => {
        if (!selectedIds.size || !window.confirm(`Delete ${selectedIds.size} selected live orders?`)) return;
        setSaving(true);
        try {
            for (const id of selectedIds) await remove(id);
            setSelectedIds(new Set());
        } catch {
            setError('Failed to delete some selected records.');
        } finally {
            setSaving(false);
        }
    };

    const toggleSelect = (id: string) => setSelectedIds(previous => {
        const next = new Set(previous);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });

    return (
        <div className="container-fluid py-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <h2 className="h3 mb-1 fw-bold text-gray-800">Flipkart Live Orders</h2>
                    <p className="text-secondary small mb-0">Import and manage active Flipkart shipment orders</p>
                </div>
                <div className="d-flex gap-2">
                    <button className="btn btn-outline-primary d-flex align-items-center gap-2" onClick={handleExport} disabled={!savedOrders.length}>
                        <Download size={18} /> Export Excel
                    </button>
                    {selectedIds.size > 0 && <button className="btn btn-danger d-flex align-items-center gap-2" onClick={handleBulkDelete} disabled={saving}>
                        <Trash2 size={18} /> Delete Selected ({selectedIds.size})
                    </button>}
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-sm-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><div className="small text-secondary">Live order records</div><div className="h3 fw-bold mb-0">{savedOrders.length}</div></div></div></div>
                <div className="col-sm-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><div className="small text-secondary">Units to dispatch</div><div className="h3 fw-bold mb-0">{savedOrders.reduce((sum, order) => sum + (order.quantity || 0), 0)}</div></div></div></div>
                <div className="col-sm-4"><div className="card border-0 shadow-sm h-100"><div className="card-body"><div className="small text-secondary">Invoice value</div><div className="h3 fw-bold mb-0">₹{savedOrders.reduce((sum, order) => sum + (order.invoiceAmount || 0), 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div></div></div></div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <div className="row align-items-center g-3">
                        <div className="col-lg-6">
                            <label className="form-label fw-medium text-secondary">Upload Flipkart Live Orders Excel</label>
                            <div className="input-group">
                                <span className="input-group-text bg-white"><Upload size={18} className="text-primary" /></span>
                                <input type="file" className="form-control" accept=".xlsx,.xls" onChange={handleFileUpload} />
                            </div>
                        </div>
                        {parsedData.length > 0 && <div className="col-lg-6">
                            <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
                                <label className="form-check form-switch mb-0">
                                    <input className="form-check-input" type="checkbox" checked={skipDuplicates} onChange={event => setSkipDuplicates(event.target.checked)} />
                                    <span className="form-check-label small">Skip duplicates</span>
                                </label>
                                <span className="small text-secondary"><span className="text-success fw-bold">{duplicateStats.newRecords} New</span> | <span className="text-warning fw-bold">{duplicateStats.duplicates} Existing/duplicate</span></span>
                            </div>
                            <div className="d-flex gap-2">
                                <button className="btn btn-success flex-grow-1 d-flex align-items-center justify-content-center gap-2" onClick={handleSaveUpload} disabled={saving || (skipDuplicates && duplicateStats.newRecords === 0)}>
                                    {saving ? <Loader size={18} className="animate-spin" /> : <Save size={18} />} Save {skipDuplicates ? duplicateStats.newRecords : parsedData.length} Records
                                </button>
                                <button className="btn btn-outline-secondary" onClick={() => setParsedData([])}>Cancel</button>
                            </div>
                        </div>}
                    </div>
                    {parsedData.length > 0 && <div className="small text-secondary mt-3">Preview: {parsedData.length} rows found. Fields not present in the sheet will be left blank.</div>}
                    {error && <div className="alert alert-danger mt-3 mb-0 d-flex align-items-center gap-2"><AlertCircle size={18} />{error}</div>}
                    {saveSuccess && <div className="alert alert-success mt-3 mb-0 d-flex align-items-center gap-2"><CheckCircle size={18} />Live orders imported successfully.</div>}
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 border-0 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                    <h5 className="mb-0 fw-bold">Saved Live Orders</h5>
                    <div className="input-group input-group-sm" style={{ maxWidth: 360 }}>
                        <span className="input-group-text bg-white"><Search size={16} className="text-secondary" /></span>
                        <input className="form-control" placeholder="Search order, shipment, SKU, buyer..." value={searchTerm} onChange={event => { setSearchTerm(event.target.value); setCurrentPage(1); }} />
                    </div>
                </div>
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0 text-nowrap">
                        <thead className="bg-light text-secondary small text-uppercase">
                            <tr><th className="ps-4"><input type="checkbox" className="form-check-input" aria-label="Select page" checked={pageOrders.length > 0 && pageOrders.every(order => order.id && selectedIds.has(order.id))} onChange={event => setSelectedIds(previous => {
                                const next = new Set(previous);
                                pageOrders.forEach(order => {
                                    if (!order.id) return;
                                    if (event.target.checked) next.add(order.id);
                                    else next.delete(order.id);
                                });
                                return next;
                            })} /></th><th>Order IDs</th><th>Product</th><th>Buyer / City</th><th>Dispatch By</th><th className="text-end">Invoice</th><th className="text-center pe-4">Actions</th></tr>
                        </thead>
                        <tbody>
                            {loading ? <tr><td colSpan={7} className="text-center py-5"><div className="spinner-border text-primary" /></td></tr> : pageOrders.length === 0 ? <tr><td colSpan={7} className="text-center py-5 text-secondary">No live orders found</td></tr> : pageOrders.map(order => <tr key={order.id}>
                                <td className="ps-4"><input type="checkbox" className="form-check-input" aria-label={`Select ${order.orderItemId || order.orderId || 'order'}`} checked={Boolean(order.id && selectedIds.has(order.id))} onChange={() => order.id && toggleSelect(order.id)} /></td>
                                <td><div className="fw-bold">{order.orderId || '—'}</div><div className="small text-secondary">Item: {order.orderItemId || '—'} · Shipment: {order.shipmentId || '—'}</div></td>
                                <td><div className="fw-medium text-truncate" style={{ maxWidth: 240 }} title={order.product}>{order.product || '—'}</div><div className="small text-secondary">SKU: {order.sku || '—'} · Qty: {order.quantity ?? 0}</div></td>
                                <td><div>{order.buyerName || order.shipToName || '—'}</div><div className="small text-secondary">{order.city || ''}{order.state ? `, ${order.state}` : ''}</div></td>
                                <td>{order.dispatchByDate || '—'}</td><td className="text-end">₹{(order.invoiceAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                <td className="pe-4"><div className="d-flex justify-content-center gap-1">
                                    <button className="btn btn-sm btn-light" title="View order" onClick={() => { setSelectedOrder(order); setEditing(false); }}><Eye size={16} className="text-primary" /></button>
                                    <button className="btn btn-sm btn-light" title="Edit order" onClick={() => { setSelectedOrder(order); setEditing(true); }}><span className="small fw-bold text-success">Edit</span></button>
                                    <button className="btn btn-sm btn-light" title="Delete order" onClick={() => handleDelete(order)}><Trash2 size={16} className="text-danger" /></button>
                                </div></td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>
                {filteredOrders.length > itemsPerPage && <div className="card-footer bg-white border-top-0 d-flex justify-content-between align-items-center">
                    <span className="small text-secondary">Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredOrders.length)} of {filteredOrders.length}</span>
                    <div className="d-flex gap-2"><button className="btn btn-sm btn-outline-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={16} /></button><span className="small align-self-center">{currentPage} / {totalPages}</span><button className="btn btn-sm btn-outline-secondary" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}><ChevronRight size={16} /></button></div>
                </div>}
            </div>

            {selectedOrder && <div className="modal d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}>
                <div className="modal-dialog modal-xl modal-dialog-scrollable modal-dialog-centered"><div className="modal-content border-0">
                    <div className="modal-header"><div><h5 className="modal-title fw-bold">{editing ? 'Edit Flipkart Live Order' : 'Flipkart Live Order'}</h5><div className="small text-secondary">{selectedOrder.orderId || selectedOrder.orderItemId}</div></div><button type="button" className="btn-close" onClick={() => { setSelectedOrder(null); setEditing(false); }} /></div>
                    <div className="modal-body"><div className="row">
                        {fieldGroups.map(group => <React.Fragment key={group.title}><div className="col-12"><h6 className="text-primary fw-bold border-bottom pb-2 mt-3">{group.title}</h6></div>{group.fields.map(field => <div className="col-md-4 col-lg-3" key={field.key}><label className="form-label small fw-bold text-secondary">{field.label}</label><input className={`form-control form-control-sm ${editing ? '' : 'bg-light'}`} type={field.type || 'text'} step={field.type === 'number' ? 'any' : undefined} readOnly={!editing} value={(selectedOrder[field.key] as string | number | undefined) ?? ''} onChange={event => setSelectedOrder(current => current ? { ...current, [field.key]: field.type === 'number' ? Number(event.target.value) : event.target.value } : current)} /></div>)}</React.Fragment>)}
                    </div></div>
                    <div className="modal-footer"><button className="btn btn-outline-secondary" onClick={() => { setSelectedOrder(null); setEditing(false); }}>{editing ? 'Cancel' : 'Close'}</button>{editing && <button className="btn btn-primary" onClick={handleSaveEdit}>Save Changes</button>}</div>
                </div></div>
            </div>}
        </div>
    );
};

export default FlipkartLiveOrders;