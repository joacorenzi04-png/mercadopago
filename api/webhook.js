const { MercadoPagoConfig, Payment } = require('mercadopago');

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

// Mercado Pago llama a esta URL cada vez que cambia el estado de un pago.
// No es la fuente de la verdad para habilitar la descarga (eso lo hace
// verify-payment.js consultando a MP en el momento), pero sirve para
// tener un registro server-side de cada operación, y es el lugar donde
// más adelante podrías, por ejemplo, mandar el mail de confirmación.
module.exports = async (req, res) => {
  try {
    const paymentId = req.query.id || req.body?.data?.id || req.query['data.id'];

    if (paymentId) {
      const payment = new Payment(client);
      const info = await payment.get({ id: paymentId });
      console.log(`[webhook] pago ${paymentId} → estado: ${info.status}`);
    }
  } catch (err) {
    console.error('[webhook] error procesando notificación', err);
  }

  // Mercado Pago solo necesita un 200 para no reintentar.
  res.status(200).send('ok');
};
