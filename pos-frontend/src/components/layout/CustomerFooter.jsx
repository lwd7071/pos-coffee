import React from 'react';
import { Link } from 'react-router-dom';
import { Coffee, Phone, Mail, MapPin, Heart } from 'lucide-react';

export default function CustomerFooter() {
  const linkClass = "relative hover:text-cream transition-colors after:absolute after:-bottom-0.5 after:left-0 after:w-full after:h-[1px] after:bg-rust after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cream-light/40 motion-reduce:transition-none motion-reduce:after:content-none inline-block";

  return (
    <footer className="bg-espresso text-cream-muted border-t border-cream-light/8 pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-rust flex items-center justify-center text-cream">
                <Coffee className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold font-serif text-cream">Coffee POS</span>
            </div>
            <p className="text-sm text-cream/90 leading-relaxed">
              Trải nghiệm cà phê đậm đà chuẩn vị và thực đơn bánh ngọt tươi mới cùng dịch vụ đặt hàng trực tuyến tiện lợi.
            </p>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-cream uppercase tracking-wider mb-4">Danh Mục</h4>
            <ul className="space-y-2 text-sm text-cream/90">
              <li><Link to="/menu" className={linkClass}>Cà phê truyền thống</Link></li>
              <li><Link to="/menu" className={linkClass}>Trái cây & Trà tươi</Link></li>
              <li><Link to="/menu" className={linkClass}>Bánh ngọt & Tráng miệng</Link></li>
              <li><Link to="/menu" className={linkClass}>Đồ uống đặc biệt</Link></li>
            </ul>
          </div>

          {/* Col 3: Customer Care */}
          <div>
            <h4 className="text-sm font-semibold text-cream uppercase tracking-wider mb-4">Hỗ Trợ Khách Hàng</h4>
            <ul className="space-y-2 text-sm text-cream/90">
              <li><Link to="/my-orders" className={linkClass}>Theo dõi đơn hàng</Link></li>
              <li><Link to="/my-addresses" className={linkClass}>Chính sách giao hàng</Link></li>
              <li><span className="hover:text-cream transition-colors cursor-pointer inline-block">Hướng dẫn thanh toán QR</span></li>
            </ul>
          </div>

          {/* Col 4: Contact info */}
          <div>
            <h4 className="text-sm font-semibold text-cream uppercase tracking-wider mb-4">Liên Hệ</h4>
            <ul className="space-y-3 text-sm text-cream/90">
              <li className="flex items-start space-x-3 group cursor-pointer">
                <MapPin className="w-4 h-4 text-rust shrink-0 mt-0.5 group-hover:text-rust-dark transition-colors" />
                <span className="group-hover:text-cream transition-colors">123 Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh</span>
              </li>
              <li className="flex items-center space-x-3 group cursor-pointer">
                <Phone className="w-4 h-4 text-rust shrink-0 group-hover:text-rust-dark transition-colors" />
                <span className="group-hover:text-cream transition-colors">Hotline: 1900 1234 (8:00 - 22:00)</span>
              </li>
              <li className="flex items-center space-x-3 group cursor-pointer">
                <Mail className="w-4 h-4 text-rust shrink-0 group-hover:text-rust-dark transition-colors" />
                <span className="group-hover:text-cream transition-colors">support@coffeepos.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-cream-light/8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-cream-muted">
          <p>© {new Date().getFullYear()} Coffee POS System. All rights reserved.</p>
          <p className="flex items-center space-x-1 mt-2 sm:mt-0">
            <span>from KMIN team with</span>
            <Heart className="w-3.5 h-3.5 text-rust fill-rust" />
          </p>
        </div>
      </div>
    </footer>
  );
}
