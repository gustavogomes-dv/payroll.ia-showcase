// Validação de assinatura de webhook (WhatsApp Cloud API).
// Módulo real do sistema, extraído do roteador de webhook.
//
// A Meta assina cada POST com HMAC-SHA256 do corpo bruto, usando o App Secret,
// e envia o resultado no header X-Hub-Signature-256. Recalcular o HMAC do lado
// do servidor e comparar prova que a requisição veio da Meta e não foi alterada.
//
// Dois detalhes importam aqui:
//
// 1. O HMAC precisa dos bytes originais da requisição. Se o corpo já passou
//    pelo JSON parser, re-serializar não reproduz os mesmos bytes (ordem de
//    chaves, espaços). Por isso o rawBody é capturado no verify callback do
//    body parser, antes do parse:
//
//      app.use(express.json({
//        verify: (req, res, buf) => { req.rawBody = buf; }
//      }));
//
// 2. A comparação usa crypto.timingSafeEqual, que leva o mesmo tempo
//    independentemente de onde as strings divergem. Comparação comum (===)
//    retorna mais rápido quando o começo difere, o que permite a um atacante
//    descobrir a assinatura byte a byte medindo tempos de resposta.

const crypto = require('crypto');

const APP_SECRET = process.env.WHATSAPP_APP_SECRET;

function assinaturaValida(req) {
  // Sem o segredo configurado, loga aviso e não bloqueia. Evita derrubar o
  // webhook num deploy com ambiente incompleto; a validação liga sozinha
  // assim que a variável existe.
  if (!APP_SECRET) {
    console.warn('[WhatsApp] App Secret ausente, validação de assinatura desativada');
    return true;
  }

  const assinatura = req.headers['x-hub-signature-256'];
  if (!assinatura) return false;
  if (!req.rawBody) return false;

  const esperado = 'sha256=' + crypto
    .createHmac('sha256', APP_SECRET)
    .update(req.rawBody)
    .digest('hex');

  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperado);

  // timingSafeEqual exige buffers do mesmo tamanho; tamanhos diferentes
  // já significam assinatura inválida.
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Uso no roteador: rejeitar antes de qualquer processamento.
//
//   router.post('/', async (req, res) => {
//     if (!assinaturaValida(req)) return res.sendStatus(403);
//     res.sendStatus(200); // a Meta exige resposta rápida
//     // ... processamento assíncrono da mensagem
//   });

module.exports = { assinaturaValida };