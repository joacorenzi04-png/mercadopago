const crypto = require('crypto');
const { MercadoPagoConfig, Payment } = require('mercadopago');

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

// Token firmado con HMAC: paymentId + vencimiento + firma.
// No es una sesión ni una cookie: es una prueba de que ESTE backend,
// con SU clave privada, verificó el pago hace poco.
function signDownloadToken(paymentId) {
  const expires = Date.now() + 15 * 60 * 1000; // 15 minutos
  const payload = `${paymentId}.${expires}`;
  const hmac = crypto
    .createHmac('sha256', process.env.DOWNLOAD_SECRET)
    .update(payload)
    .digest('hex');
  return Buffer.from(`${payload}.${hmac}`).toString('base64url');
}

module.exports = async (req, res) => {
  const paymentId = req.query.payment_id || req.query.collection_id;

  if (!paymentId) {
    return res.status(400).json({ ok: false, error: 'Falta el identificador de pago' });
  }

  try {
    const payment = new Payment(client);
    const info = await payment.get({ id: paymentId });

    // Nunca confiamos en el status que venga por query string.
    // Lo volvemos a preguntar acá, con la clave privada, directo a Mercado Pago.
    const approved = info.status === 'approved';

    if (!approved) {
      return res.status(200).json({ ok: false, status: info.status });
    }

    const token = signDownloadToken(paymentId);
    return res.status(200).json({ ok: true, token });
  } catch (err) {
    console.error('Error verificando pago', err);
    return res.status(500).json({ ok: false, error: 'No se pudo verificar el pago' });
  }
};
