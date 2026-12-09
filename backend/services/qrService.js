const QRCode = require('qrcode');

const buildQrPayload = ({
  registrationId,
  eventId,
  eventSlug,
  participantName,
  ticketCategoryName,
}) => {
  return JSON.stringify({
    platform: 'Eventify',
    registrationId,
    eventId: String(eventId),
    eventSlug,
    participantName,
    ticketCategory: ticketCategoryName,
  });
};

const generateQrDataUrl = async (payloadObj) => {
  const payload = typeof payloadObj === 'string' ? payloadObj : buildQrPayload(payloadObj);
  return QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
};

module.exports = { buildQrPayload, generateQrDataUrl };
