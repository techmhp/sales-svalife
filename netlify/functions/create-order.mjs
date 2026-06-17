/**
 * Netlify Function — create-order
 * Creates a Razorpay order server-side so RAZORPAY_KEY_SECRET never reaches the browser.
 *
 * Required env vars (Netlify dashboard → Environment variables):
 *   RAZORPAY_KEY_ID     – e.g. rzp_live_SHexBwLJ5vUlNi
 *   RAZORPAY_KEY_SECRET – mark as Secret
 */
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const KEY_ID     = process.env.RAZORPAY_KEY_ID;
  const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

  if (!KEY_ID || !KEY_SECRET) {
    console.error('[create-order] Razorpay env vars missing');
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Payment gateway not configured' }),
    };
  }

  try {
    const { name = '', mobile = '', amount } = JSON.parse(event.body ?? '{}');

    if (!amount || typeof amount !== 'number') {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'amount (in paise) is required' }),
      };
    }

    const credentials = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization:  `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt:  `rcpt_${Date.now()}`,
        notes:    { name, mobile },
      }),
    });

    const rzpBody = await rzpRes.text();
    if (!rzpRes.ok) {
      console.error('[create-order] Razorpay error:', rzpRes.status, rzpBody);
      return {
        statusCode: rzpRes.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Order creation failed' }),
      };
    }

    const order = JSON.parse(rzpBody);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId:  order.id,
        amount:   order.amount,
        currency: order.currency,
        keyId:    KEY_ID,
      }),
    };
  } catch (err) {
    console.error('[create-order] Unhandled error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
