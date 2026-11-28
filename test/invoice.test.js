const test = require('node:test');
const assert = require('node:assert');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function order(id, items, coupon) {
  return {
    id,
    coupon: coupon || '',
    items
  };
}

function assertInvoiceAndPricing(orderData, expectedInvoice, expectedPricing) {
  const invoiceFigures = invoice.computeInvoiceFigures(orderData);
  const pricingFigures = pricing.computeTotals(orderData.items, orderData.coupon);

  assert.strictEqual(invoiceFigures.subtotal, expectedInvoice.subtotal);
  assert.strictEqual(invoiceFigures.discount, expectedInvoice.discount);
  assert.strictEqual(invoiceFigures.tax, expectedInvoice.tax);
  assert.strictEqual(invoiceFigures.cgst, expectedInvoice.cgst);
  assert.strictEqual(invoiceFigures.sgst, expectedInvoice.sgst);
  assert.strictEqual(invoiceFigures.total, expectedInvoice.total);
  assert.deepStrictEqual(
    invoiceFigures.rows.map((row) => ({
      gstPercent: row.gstPercent,
      line: row.line,
      lineTax: row.lineTax
    })),
    expectedInvoice.rows
  );

  assert.strictEqual(pricingFigures.subtotal, expectedPricing.subtotal);
  assert.strictEqual(pricingFigures.discount, expectedPricing.discount);
  assert.strictEqual(pricingFigures.tax, expectedPricing.tax);
  assert.strictEqual(pricingFigures.cgst, expectedPricing.cgst);
  assert.strictEqual(pricingFigures.sgst, expectedPricing.sgst);
  assert.strictEqual(pricingFigures.total, expectedPricing.total);
}

test('CURRENT BEHAVIOUR: #1001-like order uses explicit 5% and 12% invoice rates', () => {
  const data = order(1001, [
    { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', gstRate: 5, price: 165, qty: 2 },
    { name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', gstRate: 12, price: 450, qty: 1 }
  ]);

  assertInvoiceAndPricing(data,
    {
      subtotal: 780,
      discount: 0,
      tax: 70.5,
      cgst: 35.25,
      sgst: 35.25,
      total: 850.5,
      rows: [
        { gstPercent: 5, line: 330, lineTax: 16.5 },
        { gstPercent: 12, line: 450, lineTax: 54 }
      ]
    },
    {
      subtotal: 780,
      discount: 0,
      tax: 70.5,
      cgst: 35.25,
      sgst: 35.25,
      total: 850.5
    }
  );
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 invoice follows capped discount and post-discount GST', () => {
  const data = order(1002, [
    { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', gstRate: 5, price: 640, qty: 1 },
    { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', gstRate: 5, price: 190, qty: 2 }
  ], 'SAVE10');

  assertInvoiceAndPricing(data,
    {
      subtotal: 1020,
      discount: 102,
      tax: 45.9,
      cgst: 22.95,
      sgst: 22.95,
      total: 963.9,
      rows: [
        { gstPercent: 5, line: 640, lineTax: 28.8 },
        { gstPercent: 5, line: 380, lineTax: 17.1 }
      ]
    },
    {
      subtotal: 1020,
      discount: 102,
      tax: 45.9,
      cgst: 22.95,
      sgst: 22.95,
      total: 963.9
    }
  );
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 invoice applies the ₹150 pricing cap before GST', () => {
  const data = order(1004, [
    { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }
  ], 'SAVE10');

  assertInvoiceAndPricing(data,
    {
      subtotal: 2240,
      discount: 150,
      tax: 104.5,
      cgst: 52.25,
      sgst: 52.25,
      total: 2194.5,
      rows: [
        { gstPercent: 5, line: 2240, lineTax: 104.5 }
      ]
    },
    {
      subtotal: 2240,
      discount: 150,
      tax: 104.5,
      cgst: 52.25,
      sgst: 52.25,
      total: 2194.5
    }
  );
});

test('CURRENT BEHAVIOUR: #1008 all-18% no-coupon invoice matches pricing', () => {
  const data = order(1008, [
    { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 140, qty: 1 },
    { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', gstRate: 18, price: 180, qty: 2 }
  ]);

  assertInvoiceAndPricing(data,
    {
      subtotal: 500,
      discount: 0,
      tax: 90,
      cgst: 45,
      sgst: 45,
      total: 590,
      rows: [
        { gstPercent: 18, line: 140, lineTax: 25.2 },
        { gstPercent: 18, line: 360, lineTax: 64.8 }
      ]
    },
    {
      subtotal: 500,
      discount: 0,
      tax: 90,
      cgst: 45,
      sgst: 45,
      total: 590
    }
  );
});

test('CORRECT BEHAVIOUR: invoice matches checkout HSN GST and capped discount', () => {
  const data = order(1004, [
    { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }
  ], 'SAVE10');
  const checkout = pricing.computeTotals(data.items, data.coupon);
  const printed = invoice.computeInvoiceFigures(data);

  assert.deepStrictEqual(
    {
      subtotal: printed.subtotal,
      discount: printed.discount,
      tax: printed.tax,
      cgst: printed.cgst,
      sgst: printed.sgst,
      total: printed.total,
      rows: printed.rows.map((row) => ({
        gstPercent: row.gstPercent,
        line: row.line,
        lineTax: row.lineTax
      }))
    },
    {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rows: checkout.lines.map((line) => ({
        gstPercent: line.gstPercent,
        line: line.gross,
        lineTax: line.tax
      }))
    }
  );
});
