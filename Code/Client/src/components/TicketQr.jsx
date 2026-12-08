import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

function TicketQr({ payload }) {
  const [image, setImage] = useState(null);

  useEffect(() => {
    let ignore = false;
    QRCode.toDataURL(payload, { width: 220, margin: 4 })
      .then((src) => {
        if (!ignore) setImage({ payload, src });
      })
      .catch(() => {
        if (!ignore) setImage({ payload, src: null });
      });
    return () => { ignore = true; };
  }, [payload]);

  if (image?.payload !== payload) return <p role="status">Đang tạo mã QR vé…</p>;
  if (!image.src) return <p role="status">Không thể tạo ảnh QR. Vui lòng tải lại trang.</p>;

  return <img src={image.src} width={220} height={220} alt="Mã QR điểm danh cá nhân" />;
}

export default TicketQr;
