import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/Common/Button/Button';
import {
  INVOICE_TEMPLATES,
  COLOR_THEMES,
  CURRENCIES,
  isLightHex,
  amountToWords,
  computeInvoiceTotals,
  formatMoney,
  generateInvoicePdfBlob,
} from './invoicePdfEngine';
import './InvoiceGenerator.css';

let itemSeq = 3;

function todayIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function createInitialInvoice() {
  return {
    template: 'simple',
    themeId: 'black-white',
    accentColor: '#111827',
    tableHeaderColor: '#111827',
    textColor: '#111827',
    pageBgColor: '#FFFFFF',
    currency: 'USD',
    invoiceNumber: 'INV-1001',
    issueDate: todayIso(0),
    dueDate: todayIso(14),
    poNumber: '',
    businessName: 'Studio Craft Co.',
    businessEmail: 'billing@studiocraft.example',
    businessPhone: '+1 (555) 234-5678',
    businessAddress: '240 Market Street, Suite 400\nSan Francisco, CA 94105',
    businessTaxId: '',
    clientName: 'Northstar Digital Ltd.',
    clientEmail: 'accounts@northstar.example',
    clientAddress: '789 Pine Avenue\nSeattle, WA 98101',
    items: [
      { id: 'item-1', description: 'UI/UX Design & Wireframes', qty: 1, rate: 850 },
      { id: 'item-2', description: 'Frontend React Development', qty: 12, rate: 75 },
    ],
    taxRate: 10,
    discountValue: 0,
    discountType: 'percent',
    shipping: 0,
    customCharges: [],
    paymentDetails: 'Bank Transfer · Account: 1234-5678-9012\nPlease include the invoice number in payment reference.',
    notes: 'Thank you for your business! Payment is due within 14 days of issue.',
    customNotes: [],
    gstQrText: '',
    gstQrLabel: 'Pay using UPI',
  };
}

function createBlankInvoice() {
  return {
    template: 'simple',
    themeId: 'black-white',
    accentColor: '#111827',
    tableHeaderColor: '#111827',
    textColor: '#111827',
    pageBgColor: '#FFFFFF',
    currency: 'USD',
    invoiceNumber: 'INV-1001',
    issueDate: todayIso(0),
    dueDate: todayIso(14),
    poNumber: '',
    businessName: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    businessTaxId: '',
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    items: [{ id: `item-${++itemSeq}`, description: '', qty: 1, rate: 0 }],
    taxRate: 0,
    discountValue: 0,
    discountType: 'percent',
    shipping: 0,
    customCharges: [],
    paymentDetails: '',
    notes: '',
    customNotes: [],
    gstQrText: '',
    gstQrLabel: 'Pay using UPI',
  };
}

export default function InvoiceGenerator() {
  const [invoice, setInvoice] = useState(createInitialInvoice);
  const [logoDataUrl, setLogoDataUrl] = useState(null);
  const [signatureDataUrl, setSignatureDataUrl] = useState(null);
  const [qrImageDataUrl, setQrImageDataUrl] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const signatureInputRef = useRef(null);
  const qrInputRef = useRef(null);

  const totals = useMemo(() => computeInvoiceTotals(invoice), [invoice]);

  const updateField = useCallback((key, value) => {
    setInvoice((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleThemeSelect = (themeId) => {
    const preset = COLOR_THEMES.find((t) => t.id === themeId);
    if (!preset) return;
    setInvoice((prev) => ({
      ...prev,
      themeId: preset.id,
      accentColor: preset.accentColor,
      tableHeaderColor: preset.tableHeaderColor,
      textColor: preset.textColor,
      pageBgColor: preset.pageBgColor,
    }));
  };

  const handleColorChange = (colorKey, hex) => {
    setInvoice((prev) => ({
      ...prev,
      themeId: 'custom',
      [colorKey]: hex,
    }));
  };

  const updateItem = (id, key, value) => {
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    }));
  };

  const addItem = () => {
    setInvoice((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `item-${++itemSeq}`, description: '', qty: 1, rate: 0 },
      ],
    }));
  };

  const removeItem = (id) => {
    setInvoice((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((row) => row.id !== id) };
    });
  };

  const addCustomCharge = () => {
    setInvoice((prev) => ({
      ...prev,
      customCharges: [
        ...(prev.customCharges || []),
        { id: `chg-${++itemSeq}`, label: '', value: 0, type: 'percent' },
      ],
    }));
  };

  const updateCustomCharge = (id, key, value) => {
    setInvoice((prev) => ({
      ...prev,
      customCharges: (prev.customCharges || []).map((c) =>
        c.id === id ? { ...c, [key]: value } : c
      ),
    }));
  };

  const removeCustomCharge = (id) => {
    setInvoice((prev) => ({
      ...prev,
      customCharges: (prev.customCharges || []).filter((c) => c.id !== id),
    }));
  };

  const addCustomNote = () => {
    setInvoice((prev) => ({
      ...prev,
      customNotes: [
        ...(prev.customNotes || []),
        { id: `note-${++itemSeq}`, label: '', value: '' },
      ],
    }));
  };

  const updateCustomNote = (id, key, value) => {
    setInvoice((prev) => ({
      ...prev,
      customNotes: (prev.customNotes || []).map((n) =>
        n.id === id ? { ...n, [key]: value } : n
      ),
    }));
  };

  const removeCustomNote = (id) => {
    setInvoice((prev) => ({
      ...prev,
      customNotes: (prev.customNotes || []).filter((n) => n.id !== id),
    }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setLogoDataUrl(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.onerror = () => {
      setError('Could not read the selected logo image.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoDataUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDataUrlUpload = (e, setter, errMsg) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setter(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.onerror = () => {
      setError(errMsg);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveSignature = () => {
    setSignatureDataUrl(null);
    if (signatureInputRef.current) signatureInputRef.current.value = '';
  };

  const handleRemoveQrImage = () => {
    setQrImageDataUrl(null);
    if (qrInputRef.current) qrInputRef.current.value = '';
  };

  const handleLoadSample = () => {
    setInvoice(createInitialInvoice());
    setError('');
  };

  const handleClear = () => {
    setInvoice(createBlankInvoice());
    handleRemoveLogo();
    handleRemoveSignature();
    handleRemoveQrImage();
    setError('');
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    setError('');
    try {
      const blob = await generateInvoicePdfBlob(invoice, logoDataUrl, {
        signatureDataUrl,
        qrImageDataUrl,
      });
      const url = URL.createObjectURL(blob);
      const safeNum = (invoice.invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9_-]+/g, '-');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeNum}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err?.message || 'Failed to generate invoice PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    // Keep document clean if navigating away
    return () => {};
  }, []);

  return (
    <div className="tool-container inv-page">
      <div className="tool-header-card inv-no-print">
        <h2>Invoice Generator</h2>
        <p>Create itemized business invoices with logo, tax, discount, live preview, and instant PDF export</p>
      </div>

      <section className="inv-workspace">
        {/* Top Controls Bar */}
        <div className="inv-topbar inv-no-print">
          <div className="inv-top-left">
            <label className="inv-inline-control">
              <span>Template</span>
                <select
                className="input-field inv-select"
                value={invoice.template || 'simple'}
                onChange={(e) => updateField('template', e.target.value)}
                aria-label="Invoice template"
              >
                {INVOICE_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inv-inline-control">
              <span>Currency</span>
              <select
                className="input-field inv-select"
                value={invoice.currency}
                onChange={(e) => updateField('currency', e.target.value)}
                aria-label="Invoice currency"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inv-inline-control">
              <span>Theme</span>
              <select
                className="input-field inv-select"
                value={invoice.themeId || 'black-white'}
                onChange={(e) => handleThemeSelect(e.target.value)}
                aria-label="Invoice color theme"
              >
                {COLOR_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
                {invoice.themeId === 'custom' && <option value="custom">Custom Colors</option>}
              </select>
            </label>
          </div>

          <div className="inv-top-actions">
            <Button variant="ghost" size="sm" onClick={handleLoadSample}>
              Sample
            </Button>
            <Button variant="secondary" size="sm" onClick={handleClear}>
              Clear
            </Button>
            <Button variant="outline" size="md" onClick={handlePrint}>
              Print
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleDownloadPdf}
              disabled={isExporting}
            >
              {isExporting ? 'Generating...' : 'Download PDF'}
            </Button>
          </div>
        </div>

        {error && (
          <div className="inv-error-banner inv-no-print" role="alert">
            <span>{error}</span>
            <Button variant="ghost" size="sm" onClick={() => setError('')}>
              Dismiss
            </Button>
          </div>
        )}

        <div className="inv-studio-grid">
          {/* Left Column: Invoice Form */}
          <div className="inv-form-col inv-no-print">
            {/* Business & Logo */}
            <div className="inv-section">
              <div className="inv-section-head">
                <span className="inv-section-title">From (Your Business)</span>
                <div className="inv-logo-actions">
                  <label htmlFor="inv-logo-input" className="inv-link-btn">
                    {logoDataUrl ? 'Change Logo' : '+ Upload Logo'}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="inv-logo-input"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    hidden
                  />
                  {logoDataUrl && (
                    <button
                      type="button"
                      className="inv-link-btn inv-link-danger"
                      onClick={handleRemoveLogo}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="inv-grid-2">
                <div className="inv-field inv-span-2">
                  <label className="inv-label" htmlFor="inv-biz-name">
                    Business / Freelancer Name
                  </label>
                  <input
                    id="inv-biz-name"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    placeholder="Your Company or Name"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-biz-email">
                    Email
                  </label>
                  <input
                    id="inv-biz-email"
                    type="email"
                    className="input-field inv-input"
                    value={invoice.businessEmail}
                    onChange={(e) => updateField('businessEmail', e.target.value)}
                    placeholder="billing@company.com"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-biz-phone">
                    Phone
                  </label>
                  <input
                    id="inv-biz-phone"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.businessPhone}
                    onChange={(e) => updateField('businessPhone', e.target.value)}
                    placeholder="+1 555-0100"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-biz-addr">
                    Address
                  </label>
                  <textarea
                    id="inv-biz-addr"
                    rows={2}
                    className="input-field inv-textarea"
                    value={invoice.businessAddress}
                    onChange={(e) => updateField('businessAddress', e.target.value)}
                    placeholder="Street, City, State, ZIP"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-biz-tax">
                    Tax / GST / VAT ID
                  </label>
                  <input
                    id="inv-biz-tax"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.businessTaxId}
                    onChange={(e) => updateField('businessTaxId', e.target.value)}
                    placeholder="Optional Tax ID"
                  />
                </div>
              </div>
            </div>

            {/* Invoice Meta & Bill To */}
            <div className="inv-section">
              <div className="inv-section-head">
                <span className="inv-section-title">Invoice &amp; Client Details</span>
              </div>

              <div className="inv-grid-2">
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-num">
                    Invoice Number
                  </label>
                  <input
                    id="inv-num"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.invoiceNumber}
                    onChange={(e) => updateField('invoiceNumber', e.target.value)}
                    placeholder="INV-1001"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-po">
                    PO / Reference
                  </label>
                  <input
                    id="inv-po"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.poNumber}
                    onChange={(e) => updateField('poNumber', e.target.value)}
                    placeholder="Optional reference"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-issue">
                    Issue Date
                  </label>
                  <input
                    id="inv-issue"
                    type="date"
                    className="input-field inv-input"
                    value={invoice.issueDate}
                    onChange={(e) => updateField('issueDate', e.target.value)}
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-due">
                    Due Date
                  </label>
                  <input
                    id="inv-due"
                    type="date"
                    className="input-field inv-input"
                    value={invoice.dueDate}
                    onChange={(e) => updateField('dueDate', e.target.value)}
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-client-name">
                    Bill To (Client Name)
                  </label>
                  <input
                    id="inv-client-name"
                    type="text"
                    className="input-field inv-input"
                    value={invoice.clientName}
                    onChange={(e) => updateField('clientName', e.target.value)}
                    placeholder="Client or Company Name"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-client-email">
                    Client Email
                  </label>
                  <input
                    id="inv-client-email"
                    type="email"
                    className="input-field inv-input"
                    value={invoice.clientEmail}
                    onChange={(e) => updateField('clientEmail', e.target.value)}
                    placeholder="client@company.com"
                  />
                </div>
                <div className="inv-field inv-span-2">
                  <label className="inv-label" htmlFor="inv-client-addr">
                    Client Address
                  </label>
                  <textarea
                    id="inv-client-addr"
                    rows={2}
                    className="input-field inv-textarea"
                    value={invoice.clientAddress}
                    onChange={(e) => updateField('clientAddress', e.target.value)}
                    placeholder="Client billing address"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="inv-section">
              <div className="inv-section-head">
                <span className="inv-section-title">Line Items ({invoice.items.length})</span>
                <button type="button" className="inv-link-btn" onClick={addItem}>
                  + Add Item
                </button>
              </div>

              <div className="inv-items-list">
                {invoice.items.map((item, idx) => (
                  <div key={item.id} className="inv-item-row">
                    <input
                      type="text"
                      className="input-field inv-input"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                      placeholder={`Item ${idx + 1} description`}
                      aria-label={`Item ${idx + 1} description`}
                    />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="input-field inv-input"
                      value={item.qty}
                      onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                      placeholder="Qty"
                      aria-label={`Item ${idx + 1} quantity`}
                    />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="input-field inv-input"
                      value={item.rate}
                      onChange={(e) => updateItem(item.id, 'rate', e.target.value)}
                      placeholder="Rate"
                      aria-label={`Item ${idx + 1} rate`}
                    />
                    <button
                      type="button"
                      className="inv-remove-btn"
                      onClick={() => removeItem(item.id)}
                      disabled={invoice.items.length <= 1}
                      title="Remove item"
                      aria-label={`Remove item ${idx + 1}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Tax, Discount, Notes */}
            <div className="inv-section">
              <div className="inv-section-head">
                <span className="inv-section-title">Taxes, Discount &amp; Notes</span>
              </div>

              <div className="inv-grid-3">
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-tax">
                    Tax (%)
                  </label>
                  <input
                    id="inv-tax"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    className="input-field inv-input"
                    value={invoice.taxRate}
                    onChange={(e) => updateField('taxRate', e.target.value)}
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-discount">
                    Discount ({invoice.discountType === 'percent' ? '%' : invoice.currency})
                  </label>
                  <div className="inv-discount-wrap">
                    <input
                      id="inv-discount"
                      type="number"
                      min="0"
                      step="any"
                      className="input-field inv-input"
                      value={invoice.discountValue}
                      onChange={(e) => updateField('discountValue', e.target.value)}
                    />
                    <button
                      type="button"
                      className="inv-unit-toggle"
                      onClick={() =>
                        updateField(
                          'discountType',
                          invoice.discountType === 'percent' ? 'fixed' : 'percent'
                        )
                      }
                      title="Toggle percent or flat discount"
                    >
                      {invoice.discountType === 'percent' ? '%' : invoice.currency}
                    </button>
                  </div>
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-shipping">
                    Shipping ({invoice.currency})
                  </label>
                  <input
                    id="inv-shipping"
                    type="number"
                    min="0"
                    step="any"
                    className="input-field inv-input"
                    value={invoice.shipping}
                    onChange={(e) => updateField('shipping', e.target.value)}
                  />
                </div>
              </div>

              <div className="inv-grid-2">
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-pay">
                    Payment Details
                  </label>
                  <textarea
                    id="inv-pay"
                    rows={2}
                    className="input-field inv-textarea"
                    value={invoice.paymentDetails}
                    onChange={(e) => updateField('paymentDetails', e.target.value)}
                    placeholder="Bank account, UPI, or PayPal instructions"
                  />
                </div>
                <div className="inv-field">
                  <label className="inv-label" htmlFor="inv-notes">
                    Notes &amp; Terms
                  </label>
                  <textarea
                    id="inv-notes"
                    rows={2}
                    className="input-field inv-textarea"
                    value={invoice.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Thank you note or payment terms"
                  />
                </div>
              </div>

              {/* Custom Extra Taxes / Fees */}
              <div className="inv-custom-block">
                <div className="inv-section-head">
                  <span className="inv-label">Custom Taxes &amp; Fees</span>
                  <button type="button" className="inv-link-btn" onClick={addCustomCharge}>
                    + Add Tax / Fee
                  </button>
                </div>
                {(invoice.customCharges || []).length > 0 && (
                  <div className="inv-items-list">
                    {(invoice.customCharges || []).map((chg, idx) => (
                      <div key={chg.id} className="inv-custom-charge-row">
                        <input
                          type="text"
                          className="input-field inv-input"
                          value={chg.label}
                          onChange={(e) => updateCustomCharge(chg.id, 'label', e.target.value)}
                          placeholder={`Label (e.g. CGST or Service Fee)`}
                          aria-label={`Custom tax or fee ${idx + 1} label`}
                        />
                        <div className="inv-discount-wrap">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input-field inv-input"
                            value={chg.value}
                            onChange={(e) => updateCustomCharge(chg.id, 'value', e.target.value)}
                            aria-label={`Custom tax or fee ${idx + 1} value`}
                          />
                          <button
                            type="button"
                            className="inv-unit-toggle"
                            onClick={() =>
                              updateCustomCharge(
                                chg.id,
                                'type',
                                chg.type === 'percent' ? 'fixed' : 'percent'
                              )
                            }
                            title="Toggle percent or fixed amount"
                          >
                            {chg.type === 'percent' ? '%' : invoice.currency}
                          </button>
                        </div>
                        <button
                          type="button"
                          className="inv-remove-btn"
                          onClick={() => removeCustomCharge(chg.id)}
                          title="Remove tax or fee"
                          aria-label={`Remove custom tax or fee ${idx + 1}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Notes / Details */}
              <div className="inv-custom-block">
                <div className="inv-section-head">
                  <span className="inv-label">Custom Fields / Extra Notes</span>
                  <button type="button" className="inv-link-btn" onClick={addCustomNote}>
                    + Add Custom Field
                  </button>
                </div>
                {(invoice.customNotes || []).length > 0 && (
                  <div className="inv-items-list">
                    {(invoice.customNotes || []).map((entry, idx) => (
                      <div key={entry.id} className="inv-custom-note-row">
                        <input
                          type="text"
                          className="input-field inv-input"
                          value={entry.label}
                          onChange={(e) => updateCustomNote(entry.id, 'label', e.target.value)}
                          placeholder="Title (e.g. GSTIN / Bank IFSC)"
                          aria-label={`Custom field ${idx + 1} title`}
                        />
                        <input
                          type="text"
                          className="input-field inv-input"
                          value={entry.value}
                          onChange={(e) => updateCustomNote(entry.id, 'value', e.target.value)}
                          placeholder="Value"
                          aria-label={`Custom field ${idx + 1} value`}
                        />
                        <button
                          type="button"
                          className="inv-remove-btn"
                          onClick={() => removeCustomNote(entry.id)}
                          title="Remove custom field"
                          aria-label={`Remove custom field ${idx + 1}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Custom Color Controls */}
            <div className="inv-section">
              <div className="inv-section-head">
                <span className="inv-section-title">Color Customization</span>
                <button
                  type="button"
                  className="inv-link-btn"
                  onClick={() => handleThemeSelect('black-white')}
                >
                  Reset Colors
                </button>
              </div>

              <div className="inv-color-grid">
                <label className="inv-color-box">
                  <span>Accent / Banner</span>
                  <div className="inv-color-pill">
                    <input
                      type="color"
                      value={invoice.accentColor}
                      onChange={(e) => handleColorChange('accentColor', e.target.value)}
                    />
                    <code>{invoice.accentColor.toUpperCase()}</code>
                  </div>
                </label>

                <label className="inv-color-box">
                  <span>Table Header</span>
                  <div className="inv-color-pill">
                    <input
                      type="color"
                      value={invoice.tableHeaderColor || '#0F172A'}
                      onChange={(e) => handleColorChange('tableHeaderColor', e.target.value)}
                    />
                    <code>{(invoice.tableHeaderColor || '#0F172A').toUpperCase()}</code>
                  </div>
                </label>

                <label className="inv-color-box">
                  <span>Text Ink</span>
                  <div className="inv-color-pill">
                    <input
                      type="color"
                      value={invoice.textColor || '#0F172A'}
                      onChange={(e) => handleColorChange('textColor', e.target.value)}
                    />
                    <code>{(invoice.textColor || '#0F172A').toUpperCase()}</code>
                  </div>
                </label>

                <label className="inv-color-box">
                  <span>Page Background</span>
                  <div className="inv-color-pill">
                    <input
                      type="color"
                      value={invoice.pageBgColor || '#FFFFFF'}
                      onChange={(e) => handleColorChange('pageBgColor', e.target.value)}
                    />
                    <code>{(invoice.pageBgColor || '#FFFFFF').toUpperCase()}</code>
                  </div>
                </label>
              </div>
            </div>

            {/* GST Tax Invoice Only: Signature/Stamp Image & Payment QR */}
            {invoice.template === 'gst-tax' && (
              <div className="inv-section">
                <div className="inv-section-head">
                  <span className="inv-section-title">GST Invoice: Signature Image &amp; QR</span>
                </div>

                <div className="inv-grid-2">
                  <div className="inv-field">
                    <span className="inv-label">Signatory / Stamp Image</span>
                    <div className="inv-logo-actions">
                      <label htmlFor="inv-sig-input" className="inv-upload-btn">
                        {signatureDataUrl ? 'Change Image' : '+ Upload Stamp / Signature'}
                      </label>
                      <input
                        ref={signatureInputRef}
                        id="inv-sig-input"
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleDataUrlUpload(
                            e,
                            setSignatureDataUrl,
                            'Could not read signature image.'
                          )
                        }
                        hidden
                      />
                      {signatureDataUrl && (
                        <button
                          type="button"
                          className="inv-link-btn inv-link-danger"
                          onClick={handleRemoveSignature}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="inv-field">
                    <span className="inv-label">Payment QR Image (Optional)</span>
                    <div className="inv-logo-actions">
                      <label htmlFor="inv-qr-input" className="inv-upload-btn">
                        {qrImageDataUrl ? 'Change QR Image' : '+ Upload QR Image'}
                      </label>
                      <input
                        ref={qrInputRef}
                        id="inv-qr-input"
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleDataUrlUpload(e, setQrImageDataUrl, 'Could not read QR image.')
                        }
                        hidden
                      />
                      {qrImageDataUrl && (
                        <button
                          type="button"
                          className="inv-link-btn inv-link-danger"
                          onClick={handleRemoveQrImage}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="inv-field">
                    <label className="inv-label" htmlFor="inv-gst-qr-text">
                      Auto QR Link / UPI ID
                    </label>
                    <input
                      id="inv-gst-qr-text"
                      type="text"
                      className="input-field inv-input"
                      value={invoice.gstQrText || ''}
                      onChange={(e) => updateField('gstQrText', e.target.value)}
                      placeholder="e.g. upi://pay?pa=name@upi"
                      disabled={Boolean(qrImageDataUrl)}
                    />
                  </div>

                  <div className="inv-field">
                    <label className="inv-label" htmlFor="inv-gst-qr-label">
                      QR Caption
                    </label>
                    <input
                      id="inv-gst-qr-label"
                      type="text"
                      className="input-field inv-input"
                      value={invoice.gstQrLabel || ''}
                      onChange={(e) => updateField('gstQrLabel', e.target.value)}
                      placeholder="Pay using UPI"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Paper Preview */}
          <div className="inv-preview-col">
            <div className="inv-preview-head inv-no-print">
              <span className="inv-col-label">Live Invoice Preview</span>
            </div>

            <article
              className={`inv-paper inv-paper--${invoice.template || 'simple'}`}
              style={{
                '--inv-accent': invoice.accentColor,
                '--inv-accent-fg': isLightHex(invoice.accentColor) ? '#0F172A' : '#FFFFFF',
                '--inv-table-hdr': invoice.tableHeaderColor || '#0F172A',
                '--inv-table-hdr-fg': isLightHex(invoice.tableHeaderColor || '#0F172A')
                  ? '#0F172A'
                  : '#FFFFFF',
                '--inv-text': invoice.textColor || '#0F172A',
                '--inv-bg': invoice.pageBgColor || '#FFFFFF',
              }}
            >
              {invoice.template === 'gst-tax' ? (
                <div className="inv-gst-sheet">
                  <div className="inv-gst-top">
                    <div className="inv-gst-brand">
                      <h3>{(invoice.businessName?.trim() || 'YOUR BUSINESS NAME').toUpperCase()}</h3>
                      <div className="inv-gst-bar">
                        {invoice.poNumber?.trim() || 'Sales & Professional Tax Invoice'}
                      </div>
                      <div className="inv-gst-addr-row">
                        <div>
                          {invoice.businessAddress && (
                            <p className="inv-multiline">{invoice.businessAddress}</p>
                          )}
                        </div>
                        <div className="inv-gst-contact-right">
                          {invoice.businessPhone && <p>Tel: {invoice.businessPhone}</p>}
                          {invoice.businessEmail && <p>Email: {invoice.businessEmail}</p>}
                        </div>
                      </div>
                    </div>
                    {logoDataUrl && (
                      <img src={logoDataUrl} alt="Company logo" className="inv-gst-logo" />
                    )}
                  </div>

                  <div className="inv-gst-box">
                    <div className="inv-gst-title-row">
                      <span>
                        {invoice.businessTaxId?.trim() ? `TAX / PAN: ${invoice.businessTaxId.trim()}` : ''}
                      </span>
                      <strong>TAX INVOICE</strong>
                      <span>ORIGINAL FOR RECIPIENT</span>
                    </div>

                    <div className="inv-gst-party-grid">
                      <div className="inv-gst-cust">
                        <div className="inv-gst-cust-head">Customer Detail</div>
                        <div className="inv-gst-cust-body">
                          <div className="inv-gst-kv">
                            <span>M/S</span>
                            <strong>{invoice.clientName?.trim() || 'Client Name'}</strong>
                          </div>
                          {invoice.clientAddress && (
                            <div className="inv-gst-kv">
                              <span>Address</span>
                              <p className="inv-multiline">{invoice.clientAddress}</p>
                            </div>
                          )}
                          {invoice.clientEmail && (
                            <div className="inv-gst-kv">
                              <span>Email</span>
                              <p>{invoice.clientEmail}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="inv-gst-meta-box">
                        <div className="inv-gst-kv">
                          <span>Invoice No.</span>
                          <strong>{invoice.invoiceNumber?.trim() || 'INV-1001'}</strong>
                        </div>
                        <div className="inv-gst-kv">
                          <span>Invoice Date</span>
                          <strong>{invoice.issueDate || '-'}</strong>
                        </div>
                        <div className="inv-gst-kv">
                          <span>Due Date</span>
                          <strong>{invoice.dueDate || '-'}</strong>
                        </div>
                        {invoice.poNumber?.trim() && (
                          <div className="inv-gst-kv">
                            <span>PO / Ref</span>
                            <strong>{invoice.poNumber.trim()}</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    <table className="inv-gst-table">
                      <thead>
                        <tr>
                          <th className="center">Sr.</th>
                          <th>Name of Product / Service</th>
                          <th className="center">Qty</th>
                          <th className="num">Rate</th>
                          <th className="num">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.items.map((item, idx) => {
                          const amt =
                            Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                          return (
                            <tr key={item.id}>
                              <td className="center">{idx + 1}</td>
                              <td>{item.description?.trim() || 'Item'}</td>
                              <td className="center">{Number(item.qty) || 0}</td>
                              <td className="num">{formatMoney(item.rate, invoice.currency)}</td>
                              <td className="num">{formatMoney(amt, invoice.currency)}</td>
                            </tr>
                          );
                        })}
                        {(totals.discountAmount > 0 ||
                          Number(invoice.taxRate) > 0 ||
                          totals.customTaxLines.length > 0 ||
                          totals.shippingAmount > 0) && (
                          <>
                            <tr className="inv-gst-sub-row">
                              <td className="center" />
                              <td className="num strong">Subtotal</td>
                              <td className="center" />
                              <td className="num" />
                              <td className="num strong">
                                {formatMoney(totals.subtotal, invoice.currency)}
                              </td>
                            </tr>
                            {totals.discountAmount > 0 && (
                              <tr className="inv-gst-extra-row">
                                <td />
                                <td className="num">Discount</td>
                                <td />
                                <td />
                                <td className="num">
                                  -{formatMoney(totals.discountAmount, invoice.currency)}
                                </td>
                              </tr>
                            )}
                            {Number(invoice.taxRate) > 0 && (
                              <tr className="inv-gst-extra-row">
                                <td />
                                <td className="num">Tax ({invoice.taxRate}%)</td>
                                <td />
                                <td />
                                <td className="num">
                                  {formatMoney(totals.taxAmount, invoice.currency)}
                                </td>
                              </tr>
                            )}
                            {totals.customTaxLines.map((l) => (
                              <tr key={l.id} className="inv-gst-extra-row">
                                <td />
                                <td className="num">{l.label}</td>
                                <td />
                                <td />
                                <td className="num">{formatMoney(l.amount, invoice.currency)}</td>
                              </tr>
                            ))}
                            {totals.shippingAmount > 0 && (
                              <tr className="inv-gst-extra-row">
                                <td />
                                <td className="num">Shipping</td>
                                <td />
                                <td />
                                <td className="num">
                                  {formatMoney(totals.shippingAmount, invoice.currency)}
                                </td>
                              </tr>
                            )}
                          </>
                        )}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={2} className="num strong">
                            Total
                          </td>
                          <td className="center strong">
                            {invoice.items.reduce(
                              (s, it) => s + Math.max(0, Number(it.qty) || 0),
                              0
                            )}
                          </td>
                          <td />
                          <td className="num strong">
                            {formatMoney(totals.total, invoice.currency)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>

                    <div className="inv-gst-words-row">
                      <div className="inv-gst-words-top">
                        <span>Total in words</span>
                        <span>(E &amp; O.E.)</span>
                      </div>
                      <strong>{amountToWords(totals.total, invoice.currency)}</strong>
                    </div>

                    <div className="inv-gst-bottom-grid">
                      <div className="inv-gst-bank-col">
                        <div className="inv-gst-bank-wrap">
                          <div className="inv-gst-bank-text">
                            <strong>Bank &amp; Terms Details</strong>
                            {invoice.paymentDetails?.trim() && (
                              <p className="inv-multiline">{invoice.paymentDetails}</p>
                            )}
                            {invoice.notes?.trim() && <p className="inv-multiline">{invoice.notes}</p>}
                            {(invoice.customNotes || [])
                              .filter((n) => n.label?.trim() && n.value?.trim())
                              .map((n) => (
                                <p key={n.id}>
                                  <strong>{n.label.trim()}:</strong> {n.value}
                                </p>
                              ))}
                          </div>

                          {(qrImageDataUrl || (invoice.gstQrText || '').trim()) && (
                            <div className="inv-gst-qr-box">
                              {qrImageDataUrl ? (
                                <img
                                  src={qrImageDataUrl}
                                  alt="Payment QR"
                                  className="inv-gst-qr-img"
                                />
                              ) : (
                                <QRCodeSVG
                                  value={(invoice.gstQrText || '').trim()}
                                  size={74}
                                  bgColor="#FFFFFF"
                                  fgColor="#0F172A"
                                  level="M"
                                />
                              )}
                              <span>{(invoice.gstQrLabel || 'Pay using QR').trim()}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="inv-gst-sign-col">
                        <span className="inv-gst-cert">
                          Certified that the particulars given above are true and correct.
                        </span>
                        <strong>For {invoice.businessName?.trim() || 'Business'}</strong>
                        {signatureDataUrl ? (
                          <div className="inv-gst-sig-wrap">
                            <img
                              src={signatureDataUrl}
                              alt="Authorised signature or stamp"
                              className="inv-gst-sig-img"
                            />
                          </div>
                        ) : (
                          <div className="inv-gst-sig-spacer" />
                        )}
                        <span className="inv-gst-auth">Authorised Signatory</span>
                      </div>
                    </div>
                  </div>

                  <p className="inv-gst-thanks">Thank you for your business!</p>
                </div>
              ) : invoice.template === 'boutique' ? (
                <div className="inv-btq-sheet">
                  <div className="inv-btq-top">
                    <div>
                      {logoDataUrl && (
                        <img src={logoDataUrl} alt="Company logo" className="inv-paper-logo" />
                      )}
                    </div>
                    <span className="inv-btq-title">Invoice</span>
                  </div>

                  <div className="inv-btq-meta-row">
                    <div>
                      <strong className="inv-btq-billed">Billed to:</strong>
                      <p>{invoice.clientName?.trim() || 'Client Name'}</p>
                      {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
                      {invoice.clientAddress && (
                        <p className="inv-multiline">{invoice.clientAddress}</p>
                      )}
                    </div>
                    <div className="inv-btq-right">
                      <p>Invoice No. {invoice.invoiceNumber?.trim() || 'INV-1001'}</p>
                      <p>{invoice.issueDate || '-'}</p>
                      {invoice.dueDate && <p>Due: {invoice.dueDate}</p>}
                    </div>
                  </div>

                  <div className="inv-paper-table-wrap">
                    <table className="inv-btq-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th className="center">Quantity</th>
                          <th className="num">Unit Price</th>
                          <th className="num">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.items.map((item) => {
                          const amt =
                            Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                          return (
                            <tr key={item.id}>
                              <td>{item.description?.trim() || 'Item'}</td>
                              <td className="center">{Number(item.qty) || 0}</td>
                              <td className="num">{formatMoney(item.rate, invoice.currency)}</td>
                              <td className="num">{formatMoney(amt, invoice.currency)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="inv-paper-totals">
                    <div className="inv-total-line">
                      <strong>Subtotal</strong>
                      <span>{formatMoney(totals.subtotal, invoice.currency)}</span>
                    </div>
                    {totals.discountAmount > 0 && (
                      <div className="inv-total-line">
                        <strong>Discount</strong>
                        <span>-{formatMoney(totals.discountAmount, invoice.currency)}</span>
                      </div>
                    )}
                    {Number(invoice.taxRate) > 0 && (
                      <div className="inv-total-line">
                        <strong>Tax ({invoice.taxRate}%)</strong>
                        <span>{formatMoney(totals.taxAmount, invoice.currency)}</span>
                      </div>
                    )}
                    {totals.customTaxLines.map((line) => (
                      <div key={line.id} className="inv-total-line">
                        <strong>{line.label}</strong>
                        <span>{formatMoney(line.amount, invoice.currency)}</span>
                      </div>
                    ))}
                    {totals.shippingAmount > 0 && (
                      <div className="inv-total-line">
                        <strong>Shipping</strong>
                        <span>{formatMoney(totals.shippingAmount, invoice.currency)}</span>
                      </div>
                    )}

                    <div className="inv-btq-total-bar">
                      <span>Total</span>
                      <strong>{formatMoney(totals.total, invoice.currency)}</strong>
                    </div>
                  </div>

                  <div className="inv-btq-thank">Thank You!</div>

                  <div className="inv-btq-footer">
                    <div>
                      <strong>Payment Information</strong>
                      {invoice.paymentDetails?.trim() && (
                        <p className="inv-multiline">{invoice.paymentDetails}</p>
                      )}
                      {invoice.notes?.trim() && <p className="inv-multiline">{invoice.notes}</p>}
                      {(invoice.customNotes || [])
                        .filter((n) => n.label?.trim() && n.value?.trim())
                        .map((n) => (
                          <p key={n.id}>
                            {n.label.trim()}: {n.value}
                          </p>
                        ))}
                    </div>
                    <div className="inv-btq-biz">
                      <h4>{invoice.businessName?.trim() || 'Your Business Name'}</h4>
                      {invoice.businessAddress && (
                        <p className="inv-multiline">{invoice.businessAddress}</p>
                      )}
                      {invoice.businessEmail && <p>{invoice.businessEmail}</p>}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {invoice.template === 'executive' ? (
                <>
                  <div
                    className="inv-exec-banner"
                    style={{ backgroundColor: invoice.accentColor }}
                  >
                    <div className="inv-exec-brand">
                      {logoDataUrl && (
                        <div className="inv-exec-logo-wrap">
                          <img src={logoDataUrl} alt="Company logo" className="inv-paper-logo" />
                        </div>
                      )}
                      <h3>{invoice.businessName?.trim() || 'Your Business Name'}</h3>
                      {(invoice.businessEmail || invoice.businessPhone) && (
                        <p>
                          {[invoice.businessEmail?.trim(), invoice.businessPhone?.trim()]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="inv-exec-title">
                      <span>INVOICE</span>
                      <strong>#{invoice.invoiceNumber?.trim() || 'INV-1001'}</strong>
                    </div>
                  </div>

                  <div className="inv-exec-cols">
                    <div>
                      <span className="inv-billto-label" style={{ color: invoice.accentColor }}>
                        FROM
                      </span>
                      {invoice.businessAddress && (
                        <p className="inv-multiline">{invoice.businessAddress}</p>
                      )}
                      {invoice.businessTaxId && <p>Tax ID: {invoice.businessTaxId}</p>}
                    </div>
                    <div>
                      <span className="inv-billto-label" style={{ color: invoice.accentColor }}>
                        BILL TO
                      </span>
                      <strong className="inv-bill-name">
                        {invoice.clientName?.trim() || 'Client Name'}
                      </strong>
                      {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
                      {invoice.clientAddress && (
                        <p className="inv-multiline">{invoice.clientAddress}</p>
                      )}
                    </div>
                    <div className="inv-exec-dates">
                      <span className="inv-billto-label" style={{ color: invoice.accentColor }}>
                        DATES
                      </span>
                      <p>Issued: {invoice.issueDate || '-'}</p>
                      <p>Due: {invoice.dueDate || '-'}</p>
                      {invoice.poNumber?.trim() && <p>PO: {invoice.poNumber.trim()}</p>}
                    </div>
                  </div>
                </>
              ) : invoice.template === 'minimal' ? (
                <>
                  <div className="inv-paper-header">
                    <div className="inv-minimal-left">
                      {logoDataUrl && (
                        <img src={logoDataUrl} alt="Company logo" className="inv-paper-logo" />
                      )}
                      <span className="inv-minimal-title">INVOICE</span>
                      <p className="inv-minimal-num">
                        No. {invoice.invoiceNumber?.trim() || 'INV-1001'}
                      </p>
                    </div>
                    <div className="inv-paper-meta">
                      <strong className="inv-minimal-biz">
                        {invoice.businessName?.trim() || 'Your Business Name'}
                      </strong>
                      {invoice.businessEmail && <p>{invoice.businessEmail}</p>}
                      {invoice.businessPhone && <p>{invoice.businessPhone}</p>}
                      {invoice.businessAddress && (
                        <p className="inv-multiline">{invoice.businessAddress}</p>
                      )}
                      {invoice.businessTaxId && <p>Tax ID: {invoice.businessTaxId}</p>}
                    </div>
                  </div>

                  <div
                    className="inv-minimal-rule"
                    style={{ backgroundColor: invoice.accentColor }}
                  />

                  <div className="inv-minimal-subgrid">
                    <div className="inv-paper-billto inv-minimal-bill">
                      <span className="inv-footer-heading">BILLED TO</span>
                      <strong>{invoice.clientName?.trim() || 'Client Name'}</strong>
                      {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
                      {invoice.clientAddress && (
                        <p className="inv-multiline">{invoice.clientAddress}</p>
                      )}
                    </div>
                    <div className="inv-paper-meta">
                      <div className="inv-meta-row">
                        <span>ISSUE DATE</span>
                        <strong>{invoice.issueDate || '-'}</strong>
                      </div>
                      <div className="inv-meta-row">
                        <span>DUE DATE</span>
                        <strong>{invoice.dueDate || '-'}</strong>
                      </div>
                      {invoice.poNumber?.trim() && (
                        <div className="inv-meta-row">
                          <span>REFERENCE</span>
                          <strong>{invoice.poNumber.trim()}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="inv-paper-header">
                    <div className="inv-paper-from">
                      {logoDataUrl && (
                        <img src={logoDataUrl} alt="Company logo" className="inv-paper-logo" />
                      )}
                      <h3>{invoice.businessName?.trim() || 'Your Business Name'}</h3>
                      {invoice.businessEmail && <p>{invoice.businessEmail}</p>}
                      {invoice.businessPhone && <p>{invoice.businessPhone}</p>}
                      {invoice.businessAddress && (
                        <p className="inv-multiline">{invoice.businessAddress}</p>
                      )}
                      {invoice.businessTaxId && <p>Tax ID: {invoice.businessTaxId}</p>}
                    </div>

                    <div className="inv-paper-meta">
                      <span className="inv-paper-title" style={{ color: invoice.accentColor }}>
                        INVOICE
                      </span>
                      <div className="inv-meta-row">
                        <span>Invoice #</span>
                        <strong>{invoice.invoiceNumber?.trim() || 'INV-1001'}</strong>
                      </div>
                      <div className="inv-meta-row">
                        <span>Issue Date</span>
                        <strong>{invoice.issueDate || '-'}</strong>
                      </div>
                      <div className="inv-meta-row">
                        <span>Due Date</span>
                        <strong>{invoice.dueDate || '-'}</strong>
                      </div>
                      {invoice.poNumber?.trim() && (
                        <div className="inv-meta-row">
                          <span>PO / Ref</span>
                          <strong>{invoice.poNumber.trim()}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="inv-paper-billto">
                    <span className="inv-billto-label" style={{ color: invoice.accentColor }}>
                      BILL TO
                    </span>
                    <strong>{invoice.clientName?.trim() || 'Client Name'}</strong>
                    {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
                    {invoice.clientAddress && (
                      <p className="inv-multiline">{invoice.clientAddress}</p>
                    )}
                  </div>
                </>
              )}

              <div className="inv-paper-table-wrap">
                <table className="inv-paper-table">
                  <thead>
                    <tr>
                      <th>Item / Description</th>
                      <th className="num">Qty</th>
                      <th className="num">Rate</th>
                      <th className="num">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => {
                      const amt =
                        Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                      return (
                        <tr key={item.id}>
                          <td>{item.description?.trim() || 'Item'}</td>
                          <td className="num">{Number(item.qty) || 0}</td>
                          <td className="num">{formatMoney(item.rate, invoice.currency)}</td>
                          <td className="num strong">
                            {formatMoney(amt, invoice.currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="inv-paper-totals">
                <div className="inv-total-line">
                  <span>Subtotal</span>
                  <strong>{formatMoney(totals.subtotal, invoice.currency)}</strong>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="inv-total-line">
                    <span>
                      Discount
                      {invoice.discountType === 'percent' ? ` (${invoice.discountValue || 0}%)` : ''}
                    </span>
                    <strong>-{formatMoney(totals.discountAmount, invoice.currency)}</strong>
                  </div>
                )}
                {Number(invoice.taxRate) > 0 && (
                  <div className="inv-total-line">
                    <span>Tax ({invoice.taxRate}%)</span>
                    <strong>{formatMoney(totals.taxAmount, invoice.currency)}</strong>
                  </div>
                )}
                {totals.customTaxLines.map((line) => (
                  <div key={line.id} className="inv-total-line">
                    <span>{line.label}</span>
                    <strong>{formatMoney(line.amount, invoice.currency)}</strong>
                  </div>
                ))}
                {totals.shippingAmount > 0 && (
                  <div className="inv-total-line">
                    <span>Shipping</span>
                    <strong>{formatMoney(totals.shippingAmount, invoice.currency)}</strong>
                  </div>
                )}

                {invoice.template === 'minimal' || invoice.template === 'simple' ? (
                  <div className="inv-total-due-minimal">
                    <span>TOTAL DUE</span>
                    <strong>{formatMoney(totals.total, invoice.currency)}</strong>
                  </div>
                ) : (
                  <div className="inv-total-due">
                    <span>TOTAL DUE</span>
                    <strong>{formatMoney(totals.total, invoice.currency)}</strong>
                  </div>
                )}
              </div>

              {(invoice.paymentDetails?.trim() ||
                invoice.notes?.trim() ||
                (invoice.customNotes || []).some((n) => n.label?.trim() && n.value?.trim())) && (
                <div className="inv-paper-footer">
                  {invoice.paymentDetails?.trim() && (
                    <div>
                      <span className="inv-footer-heading">PAYMENT DETAILS</span>
                      <p className="inv-multiline">{invoice.paymentDetails}</p>
                    </div>
                  )}
                  {invoice.notes?.trim() && (
                    <div>
                      <span className="inv-footer-heading">NOTES &amp; TERMS</span>
                      <p className="inv-multiline">{invoice.notes}</p>
                    </div>
                  )}
                  {(invoice.customNotes || [])
                    .filter((n) => n.label?.trim() && n.value?.trim())
                    .map((n) => (
                      <div key={n.id}>
                        <span className="inv-footer-heading">{n.label.trim().toUpperCase()}</span>
                        <p className="inv-multiline">{n.value}</p>
                      </div>
                    ))}
                </div>
              )}
                </>
              )}
            </article>

            <div className="inv-preview-cta inv-no-print">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleDownloadPdf}
                disabled={isExporting}
              >
                {isExporting ? 'Generating Invoice PDF...' : 'Download Invoice PDF'}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
