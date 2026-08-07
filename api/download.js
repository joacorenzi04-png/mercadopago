const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function verifyToken(token) {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const [paymentId, expires, hmac] = decoded.split('.');
    if (!paymentId || !expires || !hmac) return false;

    const payload = `${paymentId}.${expires}`;
    const expected = crypto
      .createHmac('sha256', process.env.DOWNLOAD_SECRET)
      .update(payload)
      .digest('hex');

    // Comparación en tiempo constante para no filtrar información por timing.
    const validSig =
      hmac.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(expected));

    if (!validSig) return false;
    if (Date.now() > Number(expires)) return false;

    return true;
  } catch {
    return false;
  }
}

module.exports = async (req, res) => {
  const token = req.query.token;

  if (!token || !verifyToken(token)) {
    res.status(403);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(
      'Este link no es válido o ya venció. Volvé a la página de confirmación de tu compra para generar uno nuevo.'
    );
  }

  const filePath = path.join(process.cwd(), 'private', 'plan-contenido-30-dias.pdf');
  const file = fs.readFileSync(filePath);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="plan-contenido-30-dias.pdf"');
  res.status(200).send(file);
};

// Le dice a Vercel que empaquete la carpeta /private junto con esta función,
// aunque no esté dentro de /public ni de /api.
module.exports.config = {
  includeFiles: 'private/**',
};
