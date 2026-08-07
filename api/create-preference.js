const { MercadoPagoConfig, Preference } = require('mercadopago');

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const siteUrl = process.env.SITE_URL; // ej: https://tu-sitio.vercel.app (sin barra final)
  const price = Number(process.env.PRICE_ARS || 20000);

  if (!siteUrl) {
    return res.status(500).json({ error: 'Falta configurar SITE_URL en las variables de entorno' });
  }

  try {
    const preference = new Preference(client);

    const result = await preference.create({
      body: {
        items: [
          {
            id: 'plan-contenido-30-dias',
            title: 'Plan de contenido de 30 días',
            description: 'Documento digital — 30 días de contenido para redes sociales',
            quantity: 1,
            unit_price: price,
            currency_id: 'ARS',
          },
        ],
        back_urls: {
          success: `${siteUrl}/success.html`,
          failure: `${siteUrl}/index.html?pago=fallido`,
          pending: `${siteUrl}/index.html?pago=pendiente`,
        },
        auto_return: 'approved',
        notification_url: `${siteUrl}/api/webhook`,
        statement_descriptor: 'PLAN30DIAS',
      },
    });

    return res.status(200).json({ init_point: result.init_point });
  } catch (err) {
    console.error('Error creando preferencia', err);
    return res.status(500).json({ error: 'No se pudo iniciar el pago. Intentá de nuevo en un momento.' });
  }
};
