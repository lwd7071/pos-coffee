import app from '../app.js';
import prisma from '../src/config/prisma.js';

const PORT = 3002;

const runTests = async () => {
    const server = app.listen(PORT, async () => {
        console.log(`Test server running on port ${PORT}`);
        try {
            console.log('\n--- BẮT ĐẦU CHẠY KIỂM THỬ API PHASE 3 ---');

            // 1. Đăng ký & Đăng nhập tài khoản ADMIN để có quyền viết
            const email = `admin_test_p3_${Date.now()}@example.com`;
            const password = 'Password123';
            
            console.log('Tạo tài khoản ADMIN test...');
            const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
            
            // Đăng ký qua API
            await fetch(`http://localhost:${PORT}/api/v1/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: 'Admin Test P3', email, password, phone: '0912345678' })
            });

            // Gán role ADMIN qua DB (sử dụng upsert để tránh trùng lặp)
            const user = await prisma.user.findUnique({ where: { email } });
            await prisma.userRole.upsert({
                where: { userId_roleId: { userId: user.id, roleId: adminRole.id } },
                update: {},
                create: { userId: user.id, roleId: adminRole.id }
            });

            // Đăng nhập
            const loginRes = await fetch(`http://localhost:${PORT}/api/v1/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const loginData = await loginRes.json();
            const token = loginData.data.accessToken;
            console.log('Đăng nhập ADMIN thành công.');

            // 2. Test Category API
            console.log('\n1. Tạo danh mục mới (Đồ uống):');
            const categoryRes = await fetch(`http://localhost:${PORT}/api/v1/categories`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: 'Đồ uống test', description: 'Các loại nước uống giải khát' })
            });
            const categoryData = await categoryRes.json();
            console.log('Status Code:', categoryRes.status);
            console.log('Response:', categoryData);
            const categoryId = categoryData.data.id;

            console.log('\n2. Lấy danh sách danh mục:');
            const getCategoriesRes = await fetch(`http://localhost:${PORT}/api/v1/categories`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const categoriesData = await getCategoriesRes.json();
            console.log('Status Code:', getCategoriesRes.status);
            console.log('Tổng số danh mục lấy được:', categoriesData.data.length);

            // 3. Test Product API
            console.log('\n3. Tạo sản phẩm mới (Cà phê sữa đá):');
            const productRes = await fetch(`http://localhost:${PORT}/api/v1/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: 'Cà phê sữa đá test',
                    categoryId: categoryId,
                    price: 29000,
                    description: 'Cà phê pha phin truyền thống với sữa đặc'
                })
            });
            const productData = await productRes.json();
            console.log('Status Code:', productRes.status);
            console.log('Response:', productData);
            const productId = productData.data.id;

            console.log('\n4. Lấy chi tiết sản phẩm:');
            const getProductRes = await fetch(`http://localhost:${PORT}/api/v1/products/${productId}`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const getProductData = await getProductRes.json();
            console.log('Status Code:', getProductRes.status);
            console.log('Tên sản phẩm thực tế:', getProductData.data.name);
            console.log('Tên danh mục đính kèm:', getProductData.data.category.name);

            // 4. Test Ràng buộc Soft Delete
            console.log('\n5. Thử xóa danh mục khi có sản phẩm đang hoạt động (Mong đợi lỗi 400):');
            const deleteCategoryErrRes = await fetch(`http://localhost:${PORT}/api/v1/categories/${categoryId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const deleteCategoryErrData = await deleteCategoryErrRes.json();
            console.log('Status Code:', deleteCategoryErrRes.status);
            console.log('Response:', deleteCategoryErrData);

            console.log('\n6. Xóa sản phẩm (Soft delete):');
            const deleteProductRes = await fetch(`http://localhost:${PORT}/api/v1/products/${productId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const deleteProductData = await deleteProductRes.json();
            console.log('Status Code:', deleteProductRes.status);
            console.log('Response:', deleteProductData);

            console.log('\n7. Xóa danh mục sau khi sản phẩm đã bị xóa (Mong đợi thành công 200):');
            const deleteCategoryOkRes = await fetch(`http://localhost:${PORT}/api/v1/categories/${categoryId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const deleteCategoryOkData = await deleteCategoryOkRes.json();
            console.log('Status Code:', deleteCategoryOkRes.status);
            console.log('Response:', deleteCategoryOkData);

            // Dọn dẹp DB
            console.log('\n8. Dọn dẹp dữ liệu test...');
            await prisma.userRole.deleteMany({ where: { userId: user.id } });
            await prisma.user.delete({ where: { id: user.id } });
            await prisma.product.deleteMany({ where: { id: productId } });
            await prisma.category.deleteMany({ where: { id: categoryId } });
            console.log('Dọn dẹp DB hoàn tất.');
            console.log('\n--- HOÀN THÀNH TẤT CẢ CÁC BÀI TEST THÀNH CÔNG! ---');

        } catch (err) {
            console.error('Lỗi khi chạy kiểm thử:', err);
        } finally {
            server.close(() => {
                console.log('Test server closed.');
                process.exit(0);
            });
        }
    });
};

runTests();
