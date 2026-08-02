export const QR_PAYMENT_METHODS = ['BANKING', 'MOMO', 'VNPAY'];
export const SUPPORTED_PAYMENT_METHODS = ['CASH', ...QR_PAYMENT_METHODS];

const META = {
  CASH: {
    type: 'CASH', label: 'Tiền mặt', shortLabel: 'Tiền mặt', qr: false,
    recipientTypeLabel: null, recipientName: null, accountNumberLabel: null,
    accountOwnerLabel: null, scanApplicationLabel: null, qrLabel: null,
  },
  BANKING: {
    type: 'BANKING', label: 'Chuyển khoản ngân hàng', shortLabel: 'Ngân hàng', qr: true,
    recipientTypeLabel: 'Ngân hàng', recipientName: null, accountNumberLabel: 'Số tài khoản',
    accountOwnerLabel: 'Chủ tài khoản', scanApplicationLabel: 'ứng dụng ngân hàng', qrLabel: 'QR ngân hàng tĩnh',
  },
  MOMO: {
    type: 'MOMO', label: 'Ví MoMo — QR tĩnh', shortLabel: 'MoMo', qr: true,
    recipientTypeLabel: 'Ví điện tử', recipientName: 'MoMo', accountNumberLabel: 'Số điện thoại',
    accountOwnerLabel: 'Chủ ví', scanApplicationLabel: 'ứng dụng MoMo', qrLabel: 'QR MoMo tĩnh',
  },
  VNPAY: {
    type: 'VNPAY', label: 'Ví VNPay — QR tĩnh', shortLabel: 'VNPay', qr: true,
    recipientTypeLabel: 'Ví điện tử', recipientName: 'VNPay', accountNumberLabel: 'Số điện thoại',
    accountOwnerLabel: 'Chủ ví', scanApplicationLabel: 'ứng dụng VNPay', qrLabel: 'QR VNPay tĩnh',
  },
};

export const isQrPaymentMethod = method => QR_PAYMENT_METHODS.includes(method);
export const getPaymentMethodMeta = method => META[method] || { type: method, label: 'Phương thức không xác định', shortLabel: method || '—', qr: false, accountNumberLabel: 'Thông tin nhận tiền' };
